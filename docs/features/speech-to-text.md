# Speech-to-Text

## Overview

Converts recorded user audio into text for KORA conversations.

## Backend

File: `app/main.py`

Endpoint: `POST /transcribe`

## Workflow

1. Capture audio from the microphone.
2. Upload the audio as a multipart file.
3. Process audio using Gemini.
4. Generate the original transcript.
5. Normalize the transcript while preserving meaning.
6. Return the transcript to the frontend.

## Response Fields

- `original_transcript`
- `transcript`
- `language`

Refer to the current backend implementation for the exact request and response contract.

## Testing

- Test English speech.
- Test Hindi speech.
- Test Hinglish speech.
- Test noisy recordings.
- Test empty or unsupported audio uploads.

## Status

Backend endpoint implemented. Complete hands-free frontend integration is pending.
