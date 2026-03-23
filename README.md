# LearnPath — AI-Powered Learning Platform

A full-stack AI learning platform with a Flask backend and React frontend.

---

## Features

- **Generate Learning Path** — AI-powered 6-milestone roadmaps
- **Skill Gap Analysis** — Find what's missing for your target role
- **Doubt Solver** — Chat with an AI tutor on any topic
- **Project Recommendations** — Portfolio-worthy project ideas
- **Milestone Quiz** — Test understanding before marking complete
- **Progress Tracking** — Track completed milestones

---

## Project Structure

```
learnpath-complete/
├── app.py              ← Flask backend
├── .env                ← Environment variables
├── requirements.txt    ← Python dependencies
├── schema.sql          ← Database setup
└── frontend/
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── App.jsx
        ├── index.js
        ├── index.css
        ├── hooks/
        │   └── useAuth.js
        ├── utils/
        │   ├── constants.js
        │   ├── auth.js
        │   └── markdown.js
        ├── components/
        │   ├── Sidebar.jsx
        │   ├── AuthModal.jsx
        │   ├── GuestWall.jsx
        │   ├── MilestoneList.jsx
        │   ├── ProgressTracker.jsx
        │   └── QuizModal.jsx
        └── pages/
            ├── Dashboard.jsx
            ├── Generate.jsx
            ├── MyPaths.jsx
            ├── SkillGap.jsx
            ├── DoubtSolver.jsx
            ├── Projects.jsx
            └── Settings.jsx
```

---

## Setup

### 1. Database

```bash
mysql -u root -p < schema.sql
```

### 2. Backend

```bash
# Install dependencies
pip install flask flask-cors python-dotenv httpx pymysql numpy

# Optional (semantic search):
pip install faiss-cpu sentence-transformers

# Configure .env
cp .env .env.local
# Edit .env with your GROQ_API_KEY and DB credentials

# Start Flask
python app.py
```

Backend runs at: http://localhost:5000

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs at: http://localhost:3000

---

## Environment Variables (.env)

```
GROQ_API_KEY=your_key_here
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=learning_paths
FLASK_PORT=5000
FLASK_ENV=development
```

Get a free Groq API key at: https://console.groq.com

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | /api/health | Health check |
| POST   | /api/auth/register | Register |
| POST   | /api/auth/login | Login |
| POST   | /api/auth/logout | Logout |
| GET    | /api/auth/me | Current user |
| POST   | /api/generate | Generate learning path |
| GET    | /api/paths | List all paths |
| GET    | /api/paths/:id | Get path detail |
| DELETE | /api/paths/:id | Delete path |
| GET    | /api/paths/:id/progress | Get progress |
| POST   | /api/paths/:id/progress | Update progress |
| GET    | /api/paths/:id/quiz/:order | Generate quiz |
| POST   | /api/skill-gap | Skill gap analysis |
| POST   | /api/doubt-solver | AI chat |
| POST   | /api/projects | Project recommendations |
| GET    | /api/courses/search | Search courses |

---

## Tech Stack

**Backend:** Flask, Groq (LLaMA 3.3 70B), MySQL, FAISS, Sentence Transformers

**Frontend:** React 18, CSS Variables, Google Fonts (Syne + DM Sans + JetBrains Mono)
