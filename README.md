# VoicePrep — AI Voice Interview Preparation Platform

VoicePrep is a full-stack AI-powered mock interview platform that helps candidates prepare for technical and HR rounds through real-time voice conversations. The AI interviewer adapts to candidate responses, asks contextual follow-up questions, speaks aloud automatically, records spoken answers in Indian English (`en-IN`), and generates a grounded performance evaluation report when the session completes.

---

##Live Demo(Takes about 5 to 10 seconds to load)
https://voice-agent-interiew.onrender.com/
 
## Features

- **Hands-Free Voice Interview Loop:** The AI interviewer speaks each question, then automatically starts microphone recording when it finishes talking.
- **Indian English (`en-IN`) Speech Recognition:** Uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) configured for Indian English by default, with options for `en-US` and `en-GB`, plus an editable text fallback.
- **Reliable Voice Playback:** Plays generated `audio/wav` speech via `POST /api/interview/tts` on macOS hosts with automatic fallback to browser `SpeechSynthesis` and manual voice selection/mute/replay controls.
- **Adaptive AI Interviewer:** Powered by Groq LLM (`qwen/qwen3.8-27b`) with structured JSON output, topic deduplication, contextual follow-ups, and strict difficulty calibration (`Beginner`, `Intermediate`, `Advanced`).
- **6 Interview Categories:** `Python`, `JavaScript`, `MERN Stack`, `SQL`, `Data Structures and Algorithms`, and `HR Interview`.
- **Grounded Evaluation Report:** Automatically evaluates technical correctness, relevance, clarity, completeness, and problem-solving approach into `overallScore`, `technicalScore`, `communicationScore` (`0–100`), `strengths`, `weaknesses`, `suggestions`, and `summary`—with zero fabricated evidence when no answers are given.
- **Modern UI & Accessibility:** Built with React, Tailwind CSS v4, light/dark theme support synced with system preferences, animated `VoiceOrb` state visualizer, keyboard focus indicators, and session-persisted feedback reports.

---

## Tech Stack

### Frontend (`client/`)
- **Framework:** React 19, Vite 6
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React
- **Routing & HTTP:** React Router v7, Axios
- **Voice APIs:** Browser Web Speech API (`SpeechRecognition`), HTML5 `Audio` + `SpeechSynthesis`

### Backend (`server/`)
- **Runtime & Framework:** Node.js (v22+), Express.js (ES Modules)
- **AI Provider:** Groq SDK (`groq-sdk`)
- **Security & Middleware:** `dotenv`, `cors`, `express-rate-limit`

---

## Project Structure

```text
voice-agent/
├── README.md
├── client/
│   ├── .env
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── ScoreBarChart.jsx
│       │   ├── ScoreRing.jsx
│       │   ├── StatusBanner.jsx
│       │   ├── TranscriptPanel.jsx
│       │   └── VoiceOrb.jsx
│       ├── context/
│       │   └── InterviewContext.jsx
│       ├── hooks/
│       │   ├── useSpeechRecognition.js
│       │   └── useSpeechSynthesis.js
│       ├── pages/
│       │   ├── FeedbackPage.jsx
│       │   ├── InterviewRoomPage.jsx
│       │   ├── LandingPage.jsx
│       │   └── SetupPage.jsx
│       └── services/
│           └── api.js
└── server/
    ├── .env
    ├── .env.example
    ├── package.json
    └── src/
        ├── app.js
        ├── server.js
        ├── config/
        │   └── groq.js
        ├── controllers/
        │   ├── evaluation.controller.js
        │   └── interview.controller.js
        ├── middleware/
        │   └── error.middleware.js
        ├── routes/
        │   ├── evaluation.routes.js
        │   └── interview.routes.js
        └── services/
            ├── evaluation.service.js
            └── interviewer.service.js
```

---

## Getting Started

### Prerequisites

- **Node.js** v18+ (tested on Node.js v22.16.0)
- **npm** v9+
- A **Groq API Key** from [console.groq.com](https://console.groq.com)
- **Google Chrome** or **Microsoft Edge** (recommended for Web Speech API microphone capture)

### 1. Configure Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env`:

```env
# Groq API Configuration (required)
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=qwen/qwen3.8-27b

# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Session & Conversation Limits (optional)
SESSION_TTL_MINUTES=30
MAX_INTERVIEW_QUESTIONS=15
MAX_CONTEXT_MESSAGES=16
```

> **macOS Note:** Port `5000` is often occupied on macOS by Control Center's AirPlay Receiver (`EADDRINUSE`). If that occurs, set `PORT=5005` (or another free port) in `server/.env` and match it in `client/.env`.

### 2. Configure Frontend (`client/`)

```bash
cd ../client
npm install
cp .env.example .env
```

Edit `client/.env` to match your backend port:

```env
VITE_API_BASE_URL=http://localhost:5000
```

### 3. Run the Application

Start the backend in one terminal:

```bash
cd server
npm run dev
```

Start the frontend in a second terminal:

```bash
cd client
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in Chrome.

### Production Build (Frontend)

```bash
cd client
npm run build
npm run preview
```

---

## API Reference

Base URL: `http://localhost:<PORT>`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service info and available endpoint directory |
| `GET` | `/api/interview/health` | Backend health, active session count, and Groq configuration status |
| `POST` | `/api/interview/start` | Starts an interview session and generates the first question |
| `POST` | `/api/interview/respond` | Submits the candidate's answer and returns a follow-up or next question |
| `POST` | `/api/interview/end` | Ends the session and generates the final evaluation report |
| `POST` | `/api/interview/tts` | Synthesizes `audio/wav` speech on macOS hosts (`501` fallback otherwise) |
| `POST` | `/api/evaluation/generate` | Ends/evaluates a session by `sessionId` |
| `GET` | `/api/evaluation/:sessionId` | Fetches the generated evaluation report for an ended session |

### Sample Payloads

**Start Interview (`POST /api/interview/start`)**
```json
{
  "category": "Python",
  "difficulty": "Intermediate",
  "language": "English"
}
```
Response (`201 Created`):
```json
{
  "success": true,
  "sessionId": "32737fd5-558f-428c-9584-3a7fbd3c7530",
  "category": "Python",
  "difficulty": "Intermediate",
  "language": "English",
  "question": "Hi there! Can you explain the difference between a shallow copy and a deep copy in Python?",
  "questionNumber": 1,
  "maxQuestions": 15,
  "status": "active",
  "expiresAt": "2026-12-19T11:20:00.000Z"
}
```

**Submit Answer (`POST /api/interview/respond`)**
```json
{
  "sessionId": "32737fd5-558f-428c-9584-3a7fbd3c7530",
  "answer": "A shallow copy duplicates the outer object while keeping references to nested objects, whereas a deep copy recursively copies nested objects."
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "sessionId": "32737fd5-558f-428c-9584-3a7fbd3c7530",
  "question": "Great explanation! When working with custom classes, how can you customize deep copy behavior in Python?",
  "isFollowUp": true,
  "questionNumber": 2,
  "maxQuestions": 15,
  "shouldEnd": false,
  "status": "active"
}
```

**End Interview & Evaluation (`POST /api/interview/end`)**
```json
{
  "sessionId": "32737fd5-558f-428c-9584-3a7fbd3c7530"
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "sessionId": "32737fd5-558f-428c-9584-3a7fbd3c7530",
  "category": "Python",
  "difficulty": "Intermediate",
  "language": "English",
  "status": "ended",
  "questionCount": 2,
  "endedAt": "2026-12-19T10:55:00.000Z",
  "evaluation": {
    "overallScore": 85,
    "technicalScore": 88,
    "communicationScore": 82,
    "strengths": [
      "Clearly contrasted shallow vs. deep copy reference semantics."
    ],
    "weaknesses": [
      "Could mention the copy module (__copy__ / __deepcopy__)."
    ],
    "suggestions": [
      "Illustrate nested list mutation behavior with a concise example."
    ],
    "summary": "Solid intermediate understanding of Python object copying with clear explanations."
  }
}
```

---

## Engineering & Security Notes

- **API Key Protection:** `GROQ_API_KEY` stays strictly in `server/.env` and is never exposed to the client bundle or API responses.
- **Rate Limiting:** Configured via `express-rate-limit` for general `/api` traffic (`120` requests / 15 min) and AI endpoints (`/start`, `/respond`, `/end`, `/evaluation` at `25` requests / min).
- **Session Lifecycle:** In-memory sessions expire after `SESSION_TTL_MINUTES` (default `30` minutes), cap active sessions (`1000`), cap answer lengths (`5000` characters), and bound context sent to the LLM (`MAX_CONTEXT_MESSAGES`).
- **Voice Fallback:** If microphone permissions are denied or `SpeechRecognition` is unsupported in the user's browser, the Interview Room remains fully usable via the text input box.
