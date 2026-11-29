# SkillOrbit AI — AI-Based Internship & Skill Tracker

Complete college minor project deliverables covering both:
1. **Live Interactive Full-Stack Application** (root directory: React + TypeScript + Tailwind CSS + Recharts + Express + SQLite + `@google/genai`), running directly on port `3000`.
2. **Django + Django REST Framework + SQLite (Dev/Preview) / Optional MySQL (Production) + Next.js Reference Deliverables** (`project-deliverables/`).

---

## Setting Up the Python Django Backend (Zero-Config SQLite by Default)

The Django backend defaults to **SQLite** (`db.sqlite3`) without requiring external MySQL credentials. MySQL is optional and only used in production when `DB_ENGINE=mysql` along with `MYSQL_DATABASE` and `MYSQL_USER` are set.

1. **Create a virtual environment and install packages:**
   ```bash
   cd project-deliverables/backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Run migrations & start Django (uses SQLite automatically):**
   ```bash
   python manage.py migrate
   python manage.py runserver 0.0.0.0:8000
   ```

3. **Optional Production MySQL Setup:**
   Uncomment `mysqlclient` in `requirements.txt`, set `DB_ENGINE=mysql` and your MySQL credentials in `.env`, create the database using `schema.sql`, and run `python manage.py migrate`.

---

## Preview CORS & Allowed Hosts

`settings.py` and `server.ts` pre-configure `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` for:
- `ais-dev-2aibkphrnnamqzaoqca2ta-569637715595.asia-southeast1.run.app`
- `ais-pre-2aibkphrnnamqzaoqca2ta-569637715595.asia-southeast1.run.app`
- `localhost` / `127.0.0.1`
