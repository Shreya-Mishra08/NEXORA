# NEXORA — AI-Based Internship & Skill Tracker

> **Track Skills. Build Experience. Unlock Opportunities.**

NEXORA is a full-stack career-readiness web application built for college students to organize internship applications, measure technical skill proficiency, store verified certificates, monitor coursework progress, and generate personalized AI career roadmaps in one private workspace.

---

## Table of Contents

- [Project Objectives & Problem Statement](#project-objectives--problem-statement)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [How the Application Works](#how-the-application-works)
- [Folder Structure](#folder-structure)
- [Getting Started (Local Setup)](#getting-started-local-setup)
- [Environment Variables](#environment-variables)
- [API Endpoints Overview](#api-endpoints-overview)
- [Screenshots](#screenshots)
- [Future Improvements](#future-improvements)
- [Conclusion](#conclusion)

---

## Project Objectives & Problem Statement

### The Problem
During college placement and internship seasons, students typically scatter their preparation across disconnected spreadsheets, notes apps, browser bookmarks, and local folders. This makes it difficult to:
- Track upcoming online assessment (OA) and interview deadlines across multiple companies.
- See which technical skills are actually strong versus which domains need urgent practice.
- Keep certificates and active course progress linked to a clear target role.
- Understand what to learn next to become interview-ready.

### Objectives
NEXORA solves this by providing a unified, student-focused platform that:
1. Centralizes **internship pipeline tracking** across Kanban and table views.
2. Quantifies **skill mastery** across six core engineering domains with interactive charts.
3. Stores **certificates and course progress** securely per student account.
4. Delivers **AI-powered skill-gap diagnostics and phased learning roadmaps** grounded in the student's actual saved data.
5. Maintains **strict account isolation**, clean UX (unsaved draft preservation, inline editing, destructive-action confirmations), and accessible dark/light themes.

---

## Key Features

- **Landing Page & Guided Product Tour**
  - Interactive 3D orbital globe built with Three.js (automatically pauses when offscreen/tab-hidden and respects `prefers-reduced-motion`).
  - Interactive 4-step Product Tour previewing the Internship Pipeline, Skill Radar, Certificates Vault, and AI Career Coach.
  - One-click demo workspace option for quick evaluation.

- **Authentication, Recovery & Guided Onboarding**
  - Student registration, sign-in, and sign-out with `scrypt` salted password hashing and HMAC-SHA256 Bearer session tokens.
  - Self-service **Password Recovery** (timed 6-digit recovery code verified via SHA-256) and **Change Password** in Settings.
  - Skippable **3-step Guided Onboarding** for new accounts to set a target career goal, starter skills, and an optional first internship.

- **Student Dashboard & Analytics**
  - Real-time KPI summary cards with animated progress rings (active applications, skill mastery average, learning hours/pace, and verified credentials).
  - Interactive **6-domain Skill Radar** (`Frontend`, `Backend`, `AI / ML`, `Database`, `Cloud & DevOps`, `Core CS`).
  - Upcoming application deadlines, pipeline stage distribution, recent activity log, and latest AI Coach readiness score.

- **Internship Tracker**
  - Switch seamlessly between a **6-stage Kanban Board** (`Saved`, `Applied`, `OA / Assessment`, `Interview`, `Offer`, `Rejected`) and a paginated **Table View**.
  - Search by company/role, filter by stage, update stages inline, preserve unsaved form drafts when closing the modal, and confirm before deleting records.

- **Skill Tracker**
  - Track skills with domain categories, proficiency levels (`Beginner`, `Intermediate`, `Advanced`), interactive `0–100%` sliders, and notes.
  - **Inline editing** directly inside skill cards, alongside Recharts **Domain Radar** and **Individual Skill Mastery** bar visualizations.

- **Certificates & Learning Progress**
  - Upload and store certificate metadata along with PDF, PNG, JPG, or WEBP files (up to 5 MB) in authenticated per-account storage with built-in file preview/download.
  - Track active courses with inline status switching (`Not Started`, `In Progress`, `Completed`) and progress/hours sliders.

- **AI Career Coach**
  - Analyzes the student's target career goal, academic branch/semester, tracked skills, and active coursework via the **Google Gemini API** (`@google/genai`) on the backend.
  - Produces a readiness score (`0–100`), identified skill gaps, prioritized skills to learn (with one-click **Track Skill**), and a phased 6-week roadmap saved to recommendation history.
  - Includes an automatic **deterministic rule-based fallback engine** if `GEMINI_API_KEY` is omitted or the upstream AI service is unavailable.

- **Profile, Theme & Developer Deliverables**
  - Editable academic profile with unsaved-change detection, **Obsidian Dark / Light Slate** theme toggle, and password-confirmed **Account Deletion**.
  - Live **OpenAPI 3.0** specification (`/api/openapi.json`) and downloadable **Postman Collection** (`/api/postman.json`).
  - Reference Python **Django + DRF + MySQL/SQLite** backend and **Next.js App Router** structure included in `project-deliverables/`.

---

## Tech Stack

### Live Full-Stack Application (Root Directory)
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Charts & Visuals:** Recharts (`RadarChart`, `BarChart`), Three.js (3D Orbital Globe), Motion (`motion`), Lucide Icons (`lucide-react`)
- **Backend Server:** Node.js, Express 4 (`tsx` runtime), Multer (multipart certificate uploads)
- **Database:** SQLite via `better-sqlite3` (`data/skillorbit.sqlite`, WAL mode & foreign-key cascades)
- **AI Integration:** Google Gemini API via `@google/genai` (server-side only, with rule-based fallback)

### Academic Reference Deliverables (`project-deliverables/`)
- **Backend Reference:** Python Django 5.1, Django REST Framework, `django-cors-headers`, `drf-spectacular` (SQLite by default; optional MySQL 8 via `schema.sql`)
- **Frontend Blueprint:** Next.js App Router layout and route specification (`project-deliverables/frontend/app_structure.md`)

---

## How the Application Works

1. **Client SPA (`src/`)**: React renders the Landing Page, Authentication/Recovery view, Guided Onboarding, and protected Workspace views. Auth tokens are kept strictly in JavaScript memory (`src/lib/api.ts`)—never in `localStorage`.
2. **Express API & Vite Middleware (`server.ts`)**: A single server on port `3000` handles both `/api/*` endpoints and serves the React frontend (via Vite middleware in development or `dist/` in production).
3. **Authentication & Data Isolation (`server/auth.ts`, `server/db.ts`)**: Protected routes verify the `Authorization: Bearer <token>` HMAC-SHA256 token and filter every SQL query by the authenticated `student_id`. Uploaded certificate files are stored with randomized UUID names under `data/uploads/` and served only to the owning account.
4. **AI Career Analysis (`server/ai.ts`)**: When a student triggers an analysis, the server sends only non-PII academic context (goal, branch, semester, skills, and course progress) to Gemini with a 10-second timeout. If unavailable, it seamlessly runs the rule-based engine and persists the output in `ai_recommendations`.

---

## Folder Structure

```text
.
├── .env.example                  # Environment variable template (placeholders only)
├── index.html                    # HTML entry point and NEXORA metadata
├── metadata.json                 # App metadata and capabilities
├── package.json                  # Dependencies and npm scripts
├── vite.config.ts                # Vite + Tailwind v4 configuration
├── server.ts                     # Express API server, upload handling & Vite integration
│
├── server/                       # Backend modules
│   ├── ai.ts                     # Gemini API integration + deterministic fallback engine
│   ├── auth.ts                   # HMAC-SHA256 session tokens & requireAuth middleware
│   ├── db.ts                     # SQLite schema, migrations & demo workspace seeding
│   └── openapi.ts                # OpenAPI 3.0 JSON & Postman collection builders
│
├── src/                          # React + TypeScript frontend
│   ├── App.tsx                   # Top-level router (Landing, Auth, Onboarding, Workspace)
│   ├── main.tsx                  # React DOM entry point
│   ├── index.css                 # Tailwind CSS entry
│   ├── assets/images/            # Static avatar & visual assets
│   ├── context/
│   │   └── AppContext.tsx        # Auth state, theme mode, toasts & unsaved draft store
│   ├── lib/
│   │   └── api.ts                # Fetch wrapper with in-memory Bearer token & blob loader
│   ├── types/
│   │   └── skillorbit.ts         # Shared TypeScript interfaces for API & UI models
│   └── components/
│       ├── AICoachView.tsx       # AI diagnostics, skill gaps, roadmap & saved history
│       ├── AnimatedProgressRing.tsx
│       ├── AuthView.tsx          # Sign in, registration & 6-digit password recovery
│       ├── BrandMark.tsx         # NEXORA orbital "N" brand mark
│       ├── CertificatesLearningView.tsx
│       ├── ConfirmDialog.tsx     # Destructive-action confirmation modal
│       ├── DashboardView.tsx     # KPIs, Skill Radar, deadlines & activity feed
│       ├── InternshipsView.tsx   # Kanban board + Table view + CRUD & draft support
│       ├── LandingPage.tsx       # Hero, 3D globe, interactive Product Tour & workflow
│       ├── OnboardingView.tsx    # Skippable 3-step setup for new students
│       ├── OrbitalGlobeCanvas.tsx# Three.js rotating orbital rings & particle globe
│       ├── ProfileSettingsView.tsx # Profile editor, theme, change password & account delete
│       ├── SkillOrbitIcons.tsx   # Floating tech stack icons (Java, Python, React, SQL)
│       ├── SkillsView.tsx        # Skill cards, inline editor, sliders & Recharts analytics
│       ├── ToastContainer.tsx    # Accessible toast notifications
│       └── WorkspaceLayout.tsx   # Collapsible glass sidebar & breadcrumb top bar
│
├── data/                         # Auto-created on first run (SQLite DB + uploads/)
│
└── project-deliverables/         # College submission reference architecture
    ├── README.md                 # Django + SQLite/MySQL setup notes
    ├── backend/                  # Django REST Framework reference project & schema.sql
    └── frontend/                 # Next.js App Router structure outline
```

---

## Getting Started (Local Setup)

### Prerequisites
- **Node.js** `v20+` (with `npm`)
- Optional: A **Google Gemini API key** (if omitted, the AI Career Coach automatically runs in rule-based fallback mode)
- Optional (for the reference Django backend in `project-deliverables/backend`): **Python 3.11+**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your own placeholder values:
```bash
cp .env.example .env
```

### 3. Database Setup
No external database installation is required. When the server starts, `server/db.ts` automatically:
- Creates the `data/` and `data/uploads/` directories.
- Initializes the SQLite database (`data/skillorbit.sqlite`) with all tables and foreign keys.
- Seeds a sample demo student workspace so you can explore the app immediately via **"Continue as Demo Student (Aarav Sharma)"** on the sign-in or landing page.

### 4. Run the Application (Development)
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### 5. Build, Typecheck & Production Run
```bash
# Run TypeScript typecheck
npm run lint

# Build frontend bundle into dist/
npm run build

# Start in production mode (serves dist/ + /api/* on port 3000)
NODE_ENV=production npm start
```

### Optional: Running the Django Reference Backend (`project-deliverables/backend`)
If you also want to run the Django + DRF reference deliverables locally (configured to use SQLite by default):
```bash
cd project-deliverables/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

---

## Environment Variables

Use `.env` for local configuration and **never commit real API keys, passwords, or secrets** to version control.

```dotenv
# Server-side Google Gemini API key (optional; rule-based fallback runs if omitted)
GEMINI_API_KEY=your_gemini_api_key_here

# Public/local URL used for CORS allowlisting and OpenAPI server metadata
APP_URL=http://localhost:3000

# Optional HMAC signing secret for session tokens (32+ random characters recommended)
SESSION_SECRET=your_random_session_secret_here

# Optional Django Reference Backend Settings (defaults to local SQLite)
DJANGO_DEBUG=True
DJANGO_SECRET_KEY=your_django_secret_key_here
DB_ENGINE=sqlite
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

# Optional Production MySQL (only used if DB_ENGINE=mysql in Django deliverables)
# MYSQL_DATABASE=your_database_name
# MYSQL_USER=your_database_user
# MYSQL_PASSWORD=your_database_password
# MYSQL_HOST=127.0.0.1
# MYSQL_PORT=3306
```

---

## API Endpoints Overview

All workspace endpoints require `Authorization: Bearer <token>`. Full interactive documentation is available while running the app at `GET /api/openapi.json` and `GET /api/postman.json`.

| Area | Endpoints |
| :--- | :--- |
| **Health & Docs** | `GET /api/health`, `GET /api/openapi.json`, `GET /api/postman.json` |
| **Auth & Account** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/change-password`, `DELETE /api/account` |
| **Onboarding & Profile** | `POST /api/onboarding/complete`, `GET /api/profile`, `PATCH /api/profile`, `GET /api/dashboard/summary` |
| **Internships** | `GET /api/internships`, `POST /api/internships`, `PATCH /api/internships/:id`, `DELETE /api/internships/:id` |
| **Skills** | `GET /api/skills`, `POST /api/skills`, `PATCH /api/skills/:id`, `DELETE /api/skills/:id` |
| **Certificates & Learning** | `GET /api/certificates`, `POST /api/certificates`, `GET /api/certificates/:id/file`, `DELETE /api/certificates/:id`, `GET /api/learning`, `POST /api/learning`, `PATCH /api/learning/:id`, `DELETE /api/learning/:id` |
| **AI Career Coach** | `GET /api/ai/recommendations`, `POST /api/ai/recommend` |

---

## Screenshots

> Add your local application screenshots to a `docs/screenshots/` folder and update the image paths below before submitting or publishing your repository.

| Landing Page & 3D Orbital Hero | Student Dashboard & Skill Radar |
| :---: | :---: |
| ![Landing Page Placeholder](docs/screenshots/landing-page.png) | ![Dashboard Placeholder](docs/screenshots/dashboard.png) |
| *3D orbital visualization & Product Tour* | *KPI rings, Recharts Skill Radar & Deadlines* |

| Internship Kanban Tracker | AI Career Coach & Roadmap |
| :---: | :---: |
| ![Internship Tracker Placeholder](docs/screenshots/internships-kanban.png) | ![AI Career Coach Placeholder](docs/screenshots/ai-coach.png) |
| *6-stage pipeline board & table view* | *Readiness score, skill gaps & phased roadmap* |

---

## Future Improvements

- **Email Delivery Integration:** Connect SMTP or a transactional email provider so password recovery codes and deadline reminders are delivered directly to student inboxes.
- **Calendar & ICS Export:** Export upcoming OA and interview deadlines to Google Calendar or `.ics` files.
- **Resume & JD Matcher:** Allow students to paste a target internship job description and compare required keywords against their tracked skills.
- **Unified Production Migration:** Add automated scripts to migrate local SQLite records directly into PostgreSQL or MySQL for multi-instance cloud hosting.

---

## Conclusion

**NEXORA** brings together internship pipeline management, technical skill analytics, verified credential storage, and structured AI career coaching into one cohesive application. Designed for clarity, security, and practical day-to-day use, it demonstrates end-to-end full-stack engineering suitable for college minor project evaluation and real student workflows.
