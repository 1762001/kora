# AI Chat

## Overview

The AI Chat feature allows users to communicate with KORA using text messages.

## Backend

File: `app/main.py`

Endpoint: `POST /chat`

## Responsibilities

- Accept user messages.
- Retrieve conversation context.
- Send prompts to Google Gemini.
- Return generated responses.
- Persist conversation history.

## Dependencies

- FastAPI
- Google GenAI SDK
- SQLite
- Environment-based Gemini configuration

## Testing

- Submit a normal text message.
- Verify the response.
- Verify conversation continuity.
- Test empty and invalid messages.
- Test Gemini API failures.

## Status

Implemented. Refer to the backend implementation for the current request and response schema.
