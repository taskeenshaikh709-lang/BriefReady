# BriefReady

**From vague requests to clear project briefs.**  
Built by **Team INNOVENTURES**

BriefReady is an intelligent project requirement clarification platform that converts vague, incomplete, and unclear client requests into structured, evidence-backed project briefs. It runs **100% locally** using Python, Flask, SQLite, spaCy, and ReportLab—no paid external AI API key required.

---

## Folder Structure

```text
briefready/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── project.py           # Project, Analysis, Brief SQLAlchemy models
│   │   ├── nlp/
│   │   │   ├── __init__.py
│   │   │   └── requirement_analyzer.py # 8-stage spaCy + regex + rule engine
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   └── api.py               # Flask REST API blueprint
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── brief_service.py     # 9-section structured brief generator
│   │   │   ├── optional_llm.py      # Optional external LLM hook (disabled by default)
│   │   │   └── pdf_service.py       # ReportLab PDF export generator
│   │   └── utils/
│   │       └── validators.py        # Input & project type validation
│   ├── tests/
│   │   └── test_briefready.py       # End-to-end Pytest suite
│   ├── .env.example
│   ├── config.py
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── components/              # ConfirmDialog, LoadingSpinner, Toast
│   │   ├── layouts/                 # AppLayout (Sidebar + Topbar)
│   │   ├── pages/                   # All 8 application views
│   │   ├── services/                # Axios API client (api.js)
│   │   ├── utils/                   # Project types, example requests, theme/profile helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Installation Instructions

### 1. Backend Setup

```bash
cd briefready/backend
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
python -m spacy download en_core_web_sm
```

### 2. Frontend Setup

```bash
cd briefready/frontend
npm install
```

---

## Environment Variables

### Backend (`briefready/backend/.env`)

Copy `.env.example` to `.env`:

```env
FLASK_APP=run.py
FLASK_ENV=development
SECRET_KEY=change-this-to-a-secure-random-secret-key
DATABASE_URL=sqlite:///briefready.db
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MAX_CONTENT_LENGTH=1048576
# Optional external LLM layer (not required for core NLP features)
OPTIONAL_LLM_PROVIDER=
OPTIONAL_LLM_API_KEY=
```

### Frontend (`briefready/frontend/.env`)

Copy `.env.example` to `.env` if you need a custom API URL (by default Vite proxies `/api` to `http://127.0.0.1:5000`):

```env
VITE_API_BASE_URL=http://127.0.0.1:5000/api
```

---

## Database Setup

BriefReady uses **SQLite** and **SQLAlchemy** (`db.create_all()` runs automatically on app startup, creating `instance/briefready.db`).

To use Flask-Migrate for schema migrations:

```bash
cd briefready/backend
flask db init
flask db migrate -m "Initial schema"
flask db upgrade
```

---

## Running the Application

Open two terminals:

**Terminal 1 — Flask Backend (`http://127.0.0.1:5000`):**
```bash
cd briefready/backend
.\venv\Scripts\python.exe run.py
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
cd briefready/frontend
npm run dev
```

---

## API Documentation

Base URL: `http://127.0.0.1:5000/api`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check (`200 OK`) |
| `GET` | `/project-types` | List supported project types |
| `POST` | `/analyze` | Validate input, run NLP engine, save `Project` & `Analysis` (`201 Created` or `200 OK` on re-analyze) |
| `POST` | `/analyze/questions` | Regenerate clarification questions for a `project_id` or raw text |
| `GET` | `/projects` | List saved projects (supports `?search=` and `?project_type=`) |
| `GET` | `/projects/<id>` | Get project details, latest analysis, and brief |
| `PUT` | `/projects/<id>` | Update project metadata or edited `brief_content` |
| `DELETE` | `/projects/<id>` | Delete a single project (cascades analyses and briefs) |
| `DELETE` | `/projects` | Clear all project history |
| `GET` | `/dashboard/stats` | Live DB statistics, recent projects, activity, and chart data |
| `POST` | `/projects/<id>/generate-brief` | Generate and save a 9-section structured project brief |
| `GET` | `/projects/<id>/export` | Download formatted PDF of the project brief |

---

## Testing Instructions

### Backend Integration & NLP Tests (Pytest)

```bash
cd briefready/backend
.\venv\Scripts\python.exe -m pytest -v
```

### Frontend Production Build Check

```bash
cd briefready/frontend
npm run build
```

---

## Deployment Instructions

1. **Backend (Gunicorn + Production DB):**
   - Set `FLASK_ENV=production`, a strong `SECRET_KEY`, `DATABASE_URL` (SQLite or PostgreSQL), and `CORS_ORIGINS` to your deployed frontend origin.
   - Start with Gunicorn: `gunicorn -w 4 -b 0.0.0.0:5000 "app:create_app()"`
2. **Frontend (Static Hosting / Nginx):**
   - Set `VITE_API_BASE_URL` to your deployed backend `/api` URL.
   - Build with `npm run build` and serve `briefready/frontend/dist/`.

---

## Completed Features & Remaining Limitations

### Completed Features
- **8-Stage Local NLP Engine (`requirement_analyzer.py`)**: spaCy `en_core_web_sm` + regex + project-type-specific checklists (Confirmed, Unclear, Missing, Vague Terms, Sentence Evidence, Clarification Questions).
- **Full Flask REST API + SQLite/SQLAlchemy**: Input validation, CORS, error handling, cascade deletes, live dashboard stats.
- **9-Section Project Brief Generator & ReportLab PDF Export**: Editable brief saved to DB and downloadable as a branded PDF.
- **8-Page React + Tailwind CSS SaaS UI**: Landing Page, Live Dashboard (with Recharts), New Analysis, Analysis Results (6 tabs), Project Brief Generator, My Projects (search/filter/edit/delete), Settings (profile, dark/light theme, clear history), and Help/About.

### Remaining Limitations
- **No User Authentication**: Single-workspace local setup; authentication was intentionally omitted rather than mocked.
- **Rule-Based + Small spaCy Model**: Highly domain-specific jargon outside the configured checklists may require manual review, though the separate `optional_llm.py` hook allows plugging in an LLM later if desired.
