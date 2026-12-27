# Conversation History

## Overview

KORA maintains conversation context using SQLite.

## Responsibilities

- Persist conversation messages.
- Associate messages with conversation sessions.
- Retrieve earlier messages for contextual AI responses.

## Implementation

File: `app/main.py`

Database: SQLite.

Refer to the current backend implementation for the database schema and retention behavior.

## Testing

- Verify message persistence.
- Verify conversation continuity.
- Verify session separation.
- Test database access errors.

## Status

Implemented.
