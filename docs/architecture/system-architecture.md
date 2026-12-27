# KORA System Architecture

## 1. Overview

KORA uses a modular frontend-backend architecture.

The React frontend manages the user interface, microphone interaction, and audio playback. The FastAPI backend manages AI communication, transcription, conversation history, and wake-word detection.

Google Gemini provides language understanding and conversational intelligence.

## 2. High-Level Architecture

```mermaid
flowchart TD
    U[User]
    MIC[Microphone]
    FE[React + Vite Frontend]
    WS[WebSocket Connection]
    REST[REST API]
    WW[openWakeWord Engine]
    STT[Gemini Speech Transcription]
    API[FastAPI Backend]
    AI[Google Gemini]
    DB[(SQLite Database)]
    TTS[Text-to-Speech]
    SP[Speaker]

    U --> MIC
    MIC --> FE
    FE --> WS
    WS --> WW
    WW -->|Wake word detected| FE
    FE -->|Recorded audio| REST
    REST --> STT
    STT --> FE
    FE -->|Recognized command| API
    API --> AI
    API --> DB
    AI --> API
    API --> FE
    FE --> TTS
    TTS --> SP
    SP --> U
```

Note: This represents the intended voice interaction architecture. The custom "Hi Kora" model and complete hands-free flow are still being developed.

## 3. Components

### 3.1 Frontend

Location: `desktop/`

Responsibilities:
- Render the KORA interface.
- Manage chat messages.
- Capture microphone audio.
- Connect to backend REST APIs.
- Maintain WebSocket communication.
- Play assistant voice responses.
- Display recording and listening states.

Technologies:
- React
- Vite
- JavaScript
- Browser Media APIs

### 3.2 Backend

Location: `app/main.py`

Responsibilities:
- Expose REST APIs through FastAPI.
- Handle chat requests.
- Integrate Google Gemini.
- Manage conversation history.
- Receive and process audio uploads.
- Provide WebSocket-based wake-word detection.

### 3.3 Wake-Word Detection

Technology: openWakeWord

Target phrase: Hi Kora

Planned model: `hi_kora.onnx`

Responsibilities:
- Process incoming microphone audio.
- Identify the configured wake phrase.
- Notify the frontend when the phrase is detected.
- Avoid triggering on ordinary conversation.

The wake-word engine should operate locally in the KORA backend or application environment without sending continuous microphone audio to Gemini.

### 3.4 Speech-to-Text

The `/transcribe` endpoint receives recorded audio and uses Gemini to generate a transcript.

Expected flow:
1. Capture user audio.
2. Upload audio to FastAPI.
3. Transcribe using Gemini.
4. Normalize the transcript without changing its meaning.
5. Pass the transcript to the chat endpoint.

### 3.5 AI Conversation Engine

Technology: Google Gemini

The `/chat` endpoint:
- Receives user messages.
- Retrieves conversation context.
- Sends prompts to Gemini.
- Returns the assistant response.
- Maintains conversation history in SQLite.

### 3.6 Text-to-Speech

The frontend currently uses browser speech synthesis for spoken responses.

Future improvements may include configurable voices and a dedicated TTS engine.

### 3.7 Database

Technology: SQLite

Current responsibility:
- Store conversation history.
- Associate messages with conversation sessions.

Future possibilities:
- Long-term assistant memory.
- User preferences.
- Tool execution history.
- Configurable assistant settings.

## 4. Communication

| Source | Destination | Protocol |
|---|---|---|
| React frontend | FastAPI | HTTP REST |
| React frontend | Wake-word service | WebSocket |
| FastAPI | Google Gemini | HTTPS |
| FastAPI | SQLite | Database connection |

## 5. Voice Interaction Lifecycle

1. KORA enters listening mode.
2. Microphone audio is processed by wake-word detection.
3. The engine detects "Hi Kora".
4. KORA starts capturing the user's command.
5. Recorded audio is sent to `/transcribe`.
6. The transcript is submitted to `/chat`.
7. Gemini generates a response.
8. The frontend displays and speaks the response.
9. KORA returns to listening mode.

## 6. Future Architecture

Potential future extensions:
- Electron desktop application.
- Mobile application.
- Modular skills and plugins.
- Calendar and email integrations.
- Retrieval-augmented generation (RAG).
- Long-term memory.
- Local speech recognition.
- Configurable AI model providers.

## 7. Security and Privacy

- Keep API keys in environment variables.
- Use HTTPS for remote communication.
- Require authentication before production deployment.
- Validate audio uploads.
- Restrict WebSocket connections.
- Avoid storing raw audio unless explicitly required.
- Provide clear microphone activation and recording indicators.

## 8. Architecture Principles

- Modular components.
- Clear API boundaries.
- Separation of UI and AI logic.
- Reusable services.
- Secure configuration.
- Extensibility for future platforms.
