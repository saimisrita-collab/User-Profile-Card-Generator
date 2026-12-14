# ProfileForge
AI-ready digital identity and profile card studio built with React + TypeScript + FastAPI + SQLite (PostgreSQL-ready).

## Features in this starter
- Profile creation and editing through real REST POST/PUT endpoints
- Pydantic validation and structured API errors
- Persistent SQLAlchemy database (SQLite by default; switch to PostgreSQL with `DATABASE_URL`)
- Live profile-card preview with themes
- Public profile page and publish/unpublish workflow
- QR-code generation endpoint
- PNG export from the browser
- Profile version snapshots and restore endpoint
- Basic analytics event tracking
- Optional AI bio enhancement endpoint (works in safe demo mode without an API key)
- API docs at `/docs`

## Run locally

**Python:** This version is configured for Python 3.14 as well as newer compatible Python releases. The dependency ranges avoid the older pinned Pillow and Pydantic Core builds that failed on Python 3.14. The `--only-binary=:all:` option asks pip to use prebuilt wheels instead of trying to compile native packages on Windows.

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install --only-binary=:all: -r requirements.txt
uvicorn app.main:app --reload
```
Backend: http://127.0.0.1:8000  
Swagger docs: http://127.0.0.1:8000/docs

### 2. Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

The Vite dev server proxies `/api` to FastAPI.

## Environment configuration
Copy `backend/.env.example` to `backend/.env` and configure:
- `DATABASE_URL` (default SQLite)
- `FRONTEND_URL`
- `OPENAI_API_KEY` (optional; bio enhancement uses demo fallback when absent)

## Notes
- This is a runnable foundation, not a production security certification.
- Authentication, user ownership, email verification, production storage, and privacy/legal review should be added before public deployment.
- For production, use PostgreSQL, private object storage, HTTPS, secure authentication, migrations (Alembic), rate limiting, and background workers.
