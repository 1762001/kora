
import os
import sqlite3
import time
import numpy as np
from openwakeword.model import Model
from fastapi import WebSocket, WebSocketDisconnect
import uuid
from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from google.genai import types
from pydantic import BaseModel
from google import genai


load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-4-neon")

if not API_KEY:
    raise RuntimeError("GEMINI_API_KEY is missing from .env")

client = genai.Client(api_key=API_KEY)
app = FastAPI(title="KORA API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://automatic-tribble-7wqwx769gxxfprrg-5173.app.github.dev"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "kora.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def initialize_database():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (conversation_id)
                    REFERENCES conversations(id)
            )
        """)


initialize_database()


class ChatRequest(BaseModel):
    message: str
    conversation_id: str | None = None


@app.get("/")
def home():
    return {"message": "KORA is online!"}


@app.get("/health")
def health():
    return {"status": "healthy", "model": MODEL_NAME}


@app.post("/chat")
def chat(request: ChatRequest):
    conversation_id = request.conversation_id or str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    with get_db() as conn:
        conversation = conn.execute(
            "SELECT id FROM conversations WHERE id = ?",
            (conversation_id,)
        ).fetchone()

        if not conversation:
            if request.conversation_id:
                raise HTTPException(
                    status_code=404,
                    detail="Conversation not found"
                )

            conn.execute(
                "INSERT INTO conversations (id, created_at) VALUES (?, ?)",
                (conversation_id, now)
            )

        history = conn.execute(
            """SELECT role, content FROM messages
               WHERE conversation_id = ?
               ORDER BY id DESC LIMIT 12""",
            (conversation_id,)
        ).fetchall()

        history = list(reversed(history))

        contents = [
            {"role": row["role"], "parts": [{"text": row["content"]}]}
            for row in history
        ]

        contents.append({
            "role": "user",
            "parts": [{"text": request.message}]
        })

        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=contents
            )
            reply = response.text or "I couldn't generate a response."
        except Exception as error:
            raise HTTPException(
                status_code=502,
                detail=f"Gemini API request failed: {str(error)}"
            )

        conn.execute(
            """INSERT INTO messages
               (conversation_id, role, content, created_at)
               VALUES (?, ?, ?, ?)""",
            (conversation_id, "user", request.message, now)
        )

        conn.execute(
            """INSERT INTO messages
               (conversation_id, role, content, created_at)
               VALUES (?, ?, ?, ?)""",
            (conversation_id, "model", reply,
             datetime.now(timezone.utc).isoformat())
        )

    return {
        "conversation_id": conversation_id,
        "model": MODEL_NAME,
        "reply": reply
    }


@app.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: str):
    with get_db() as conn:
        rows = conn.execute(
            """SELECT role, content, created_at FROM messages
               WHERE conversation_id = ?
               ORDER BY id""",
            (conversation_id,)
        ).fetchall()

    if not rows:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return {"conversation_id": conversation_id, "messages": [dict(r) for r in rows]}

@app.post("/transcribe")
async def transcribe_audio(audio: UploadFile = File(...)):
    if not audio.content_type or not audio.content_type.startswith("audio/"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid audio file."
        )

    audio_bytes = await audio.read()

    if not audio_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded audio file is empty."
        )

    try:
        # Stage 1: Transcribe the original audio
        transcription_response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[
                types.Part.from_bytes(
                    data=audio_bytes,
                    mime_type=audio.content_type
                ),
                """
                Transcribe this audio accurately.

                Support Hindi, English, and Hinglish.
                Preserve natural language switching.
                Use Devanagari for Hindi and English script for English.
                Always spell the AI companion's name as KORA.
                Preserve the speaker's original meaning and wording.
                Do not translate the speech.
                Return only the transcription.
                """
            ]
        )

        original_transcript = (
            transcription_response.text or ""
        ).strip()

        if not original_transcript:
            raise HTTPException(
                status_code=502,
                detail="Could not transcribe the audio."
            )

        # Stage 2: Correct grammar without changing meaning
        correction_response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[
                f"""
                You are the language correction engine for KORA.

                Correct the following speech transcription.

                Rules:
                1. Correct obvious grammar and spelling mistakes.
                2. Support Hindi, English, and Hinglish.
                3. Preserve natural Hinglish language mixing.
                4. Never translate the text into another language.
                5. Always write the companion's name as KORA.
                6. Preserve the speaker's intended meaning and tone.
                7. Do not add information or invent sentences.
                8. If a sentence is already correct, leave it unchanged.

                Original transcription:
                {original_transcript}

                Return only the corrected transcription.
                """
            ]
        )

        corrected_transcript = (
            correction_response.text or original_transcript
        ).strip()

        return {
            "original_transcript": original_transcript,
            "transcript": corrected_transcript,
            "language": "auto-detected"
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Audio transcription failed: {str(error)}"
        )

    finally:
        await audio.close()


@app.websocket("/ws/wake-word")
async def wake_word_detection(websocket: WebSocket):
    await websocket.accept()

    try:
        model = Model(
            wakeword_models=["hey_jarvis"],
            inference_framework="onnx"
        )

        audio_buffer = np.empty(0, dtype=np.int16)
        last_detection = 0.0

        await websocket.send_json({
            "event": "ready",
            "message": "KORA wake-word detection is active."
        })

        while True:
            data = await websocket.receive_bytes()

            # Browser sends mono Float32 PCM at 16 kHz.
            audio_float = np.frombuffer(data, dtype="<f4")

            audio_int16 = (
                np.clip(audio_float, -1.0, 1.0) * 32767
            ).astype(np.int16)

            audio_buffer = np.concatenate(
                (audio_buffer, audio_int16)
            )

            while len(audio_buffer) >= 1280:
                frame = audio_buffer[:1280]
                audio_buffer = audio_buffer[1280:]

                prediction = model.predict(frame)
                score = float(prediction.get("hey_jarvis", 0.0))

                now = time.monotonic()

                if score >= 0.5 and now - last_detection > 2:
                    last_detection = now

                    await websocket.send_json({
                        "event": "wake_detected",
                        "phrase": "hey_jarvis",
                        "score": score
                    })

    except WebSocketDisconnect:
        print("KORA wake-word client disconnected.")

    except Exception as error:
        print(f"KORA wake-word error: {error}")

        try:
            await websocket.close(code=1011)
        except Exception:
            pass