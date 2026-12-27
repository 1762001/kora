# KORA – Your Personal AI Companion

KORA is a personal AI assistant designed to provide natural voice and text interactions through a web application, with future support for desktop and mobile platforms.

The goal is to build an intelligent, always-available assistant that can understand natural language, respond conversationally, and support extensible AI-powered features.

## Project Vision

- Natural voice-based interaction.
- Custom "Hi Kora" wake-word detection.
- AI-powered conversations using Google Gemini.
- Speech-to-text transcription.
- Text-to-speech responses.
- Persistent conversation history.
- Modular architecture for future capabilities.
- Future desktop application using Electron.
- Potential mobile application.

## Architecture

KORA currently follows a frontend-backend architecture.

See [System Architecture](docs/architecture/system-architecture.md).

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, FastAPI |
| AI Model | Google Gemini |
| Wake Word | openWakeWord |
| Wake Word Training | openWakeWord custom training |
| Voice Processing | MediaRecorder, Gemini transcription |
| Database | SQLite |
| API Communication | REST API, WebSocket |
| Runtime | GitHub Codespaces |

## Repository Structure

```text
kora/
├── app/
│   ├── main.py
│   └── models/
├── desktop/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   ├── .env
│   └── package.json
├── docs/
│   ├── architecture/
│   ├── features/
│   ├── decisions/
│   └── templates/
├── .env
├── requirements.txt
└── README.md
```

## Getting Started

### Prerequisites

- Python 3
- Node.js and npm
- Google Gemini API key
- Git

### Backend Setup

From the repository root:

```bash
pip install -r requirements.txt
```

Configure the root `.env` file:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
```

Start the backend:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend:
- API: http://localhost:8000
- Health: http://localhost:8000/health
- Swagger documentation: http://localhost:8000/docs

### Frontend Setup

Open another terminal:

```bash
cd /workspaces/kora/desktop
npm install
npm run dev -- --host 0.0.0.0
```

Frontend:
- http://localhost:5173

The frontend `.env` file should contain:

```env
VITE_API_URL=http://localhost:8000
```

For GitHub Codespaces, replace the local API URL with the forwarded HTTPS URL of port 8000.

Restart Vite after changing environment variables.

### Running Both Services

Run the backend and frontend in two separate terminal sessions.

Backend terminal:

```bash
cd /workspaces/kora
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Frontend terminal:

```bash
cd /workspaces/kora/desktop
npm run dev -- --host 0.0.0.0
```

## API Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/health` | GET | Backend health check |
| `/chat` | POST | AI conversation |
| `/transcribe` | POST | Audio transcription |
| `/ws/wake-word` | WebSocket | Wake-word detection |

## Development Roadmap

- [x] Initial React frontend
- [x] FastAPI backend
- [x] Gemini chat integration
- [x] SQLite conversation history
- [x] Audio transcription endpoint
- [x] Initial wake-word WebSocket endpoint
- [ ] Train custom "Hi Kora" wake-word model
- [ ] Integrate custom ONNX wake-word model
- [ ] Implement reliable voice activity detection
- [ ] Complete hands-free voice interaction
- [ ] Improve text-to-speech experience
- [ ] Add assistant memory and personalization
- [ ] Add extensible skills and tools
- [ ] Build desktop application
- [ ] Explore mobile application

## Documentation

- [System Architecture](docs/architecture/system-architecture.md)
- [Feature Documentation Index](docs/features/README.md)
- [Architecture Decisions](docs/decisions/README.md)
- [Feature Documentation Template](docs/templates/feature-template.md)

## Security Notes

- Never commit `.env` files or API keys.
- Do not expose production API endpoints without authentication.
- Restrict CORS origins in production.
- Treat microphone access and audio recordings as sensitive data.

## Project Status

KORA is under active development. Features marked as planned or in progress are not necessarily production-ready.

## Developer Commands

### 1. Install Dependencies

Backend:

```bash
cd /workspaces/kora
pip install -r requirements.txt
```

Frontend:

```bash
cd /workspaces/kora/desktop
npm install
```

### 2. Start Backend

Open Terminal 1:

```bash
cd /workspaces/kora
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend URLs:

- API: http://localhost:8000
- Health: http://localhost:8000/health
- Swagger: http://localhost:8000/docs

### 3. Start Frontend

Open Terminal 2:

```bash
cd /workspaces/kora/desktop
npm run dev -- --host 0.0.0.0
```

Frontend URL:

- http://localhost:5173

### 4. Start Both Services

KORA currently requires two terminal sessions.

**Terminal 1 – Backend**

```bash
cd /workspaces/kora && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 – Frontend**

```bash
cd /workspaces/kora/desktop && npm run dev -- --host 0.0.0.0
```

### 5. Verify Backend

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{
  "status": "healthy",
  "model": "your-configured-model"
}
```

### 6. Check Running Processes

```bash
ps aux | grep -E 'uvicorn|vite'
```

### 7. Stop Services

Press `CTRL + C` in each terminal running KORA.

### 8. Git Commands

Check modified files:

```bash
git status
```

Stage documentation:

```bash
git add README.md docs/
```

Commit:

```bash
git commit -m "docs: add KORA architecture and feature documentation"
```

Push:

```bash
git push
```

### 9. GitHub Codespaces Configuration

Forward these ports:

| Port | Service |
|---|---|
| 5173 | React frontend |
| 8000 | FastAPI backend |

For Codespaces, configure `desktop/.env` with the forwarded backend URL:

```env
VITE_API_URL=https://YOUR-CODESPACE-8000.app.github.dev
```

Restart the Vite server after changing environment variables.

Ensure backend CORS allows the frontend's forwarded HTTPS origin.

### 10. Environment and Security

- Keep API keys in the root `.env`.
- Never commit `.env` files.
- Do not hardcode credentials in frontend code.
- Use HTTPS and authentication before production deployment.


## Developer Commands

### 1. Install Dependencies

Backend:

```bash
cd /workspaces/kora
pip install -r requirements.txt
```

Frontend:

```bash
cd /workspaces/kora/desktop
npm install
```

### 2. Start Backend

Open Terminal 1:

```bash
cd /workspaces/kora
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend URLs:

- API: http://localhost:8000
- Health: http://localhost:8000/health
- Swagger: http://localhost:8000/docs

### 3. Start Frontend

Open Terminal 2:

```bash
cd /workspaces/kora/desktop
npm run dev -- --host 0.0.0.0
```

Frontend URL:

- http://localhost:5173

### 4. Start Both Services

KORA currently requires two terminal sessions.

**Terminal 1 – Backend**

```bash
cd /workspaces/kora && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 – Frontend**

```bash
cd /workspaces/kora/desktop && npm run dev -- --host 0.0.0.0
```

### 5. Verify Backend

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{
  "status": "healthy",
  "model": "your-configured-model"
}
```

### 6. Check Running Processes

```bash
ps aux | grep -E 'uvicorn|vite'
```

### 7. Stop Services

Press `CTRL + C` in each terminal running KORA.

### 8. Git Commands

Check modified files:

```bash
git status
```

Stage documentation:

```bash
git add README.md docs/
```

Commit:

```bash
git commit -m "docs: add KORA architecture and feature documentation"
```

Push:

```bash
git push
```

### 9. GitHub Codespaces Configuration

Forward these ports:

| Port | Service |
|---|---|
| 5173 | React frontend |
| 8000 | FastAPI backend |

For Codespaces, configure `desktop/.env` with the forwarded backend URL:

```env
VITE_API_URL=https://YOUR-CODESPACE-8000.app.github.dev
```

Restart the Vite server after changing environment variables.

Ensure backend CORS allows the frontend's forwarded HTTPS origin.

### 10. Environment and Security

- Keep API keys in the root `.env`.
- Never commit `.env` files.
- Do not hardcode credentials in frontend code.
- Use HTTPS and authentication before production deployment.

