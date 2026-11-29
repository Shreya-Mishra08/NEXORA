import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const uploadsDir = path.resolve(dataDir, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const dbPath = path.resolve(dataDir, 'skillorbit.sqlite');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      college TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT '',
      semester INTEGER NOT NULL DEFAULT 6,
      graduation_year INTEGER NOT NULL DEFAULT 2027,
      career_goal TEXT NOT NULL DEFAULT 'Full-Stack Software Engineer',
      bio TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      linkedin_url TEXT NOT NULL DEFAULT '',
      theme_preference TEXT NOT NULL DEFAULT 'dark',
      email_reminders INTEGER NOT NULL DEFAULT 1,
      weekly_digest INTEGER NOT NULL DEFAULT 1,
      avatar_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS internships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      company TEXT NOT NULL,
      role TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT 'Remote',
      work_mode TEXT NOT NULL DEFAULT 'Hybrid',
      stipend TEXT NOT NULL DEFAULT '',
      applied_date TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      deadline TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Saved',
      notes TEXT NOT NULL DEFAULT '',
      job_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Core CS',
      level TEXT NOT NULL DEFAULT 'Intermediate',
      progress INTEGER NOT NULL DEFAULT 50,
      target_role_weight INTEGER NOT NULL DEFAULT 80,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL,
      credential_id TEXT NOT NULL DEFAULT '',
      credential_url TEXT NOT NULL DEFAULT '',
      completion_date TEXT NOT NULL DEFAULT '',
      expiry_date TEXT NOT NULL DEFAULT '',
      file_path TEXT,
      file_name TEXT,
      skills_covered TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      course_title TEXT NOT NULL,
      platform TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Core CS',
      progress_percent INTEGER NOT NULL DEFAULT 0,
      hours_completed REAL NOT NULL DEFAULT 0,
      total_hours REAL NOT NULL DEFAULT 10,
      status TEXT NOT NULL DEFAULT 'In Progress',
      target_date TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ai_recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      career_goal TEXT NOT NULL,
      source TEXT NOT NULL,
      fallback_reason TEXT,
      summary TEXT NOT NULL,
      readiness_score INTEGER NOT NULL DEFAULT 0,
      skill_gaps_json TEXT NOT NULL,
      recommended_skills_json TEXT NOT NULL,
      roadmap_steps_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_title TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Non-destructive migration for existing databases: add onboarding_completed if missing
  const profileCols = db.prepare(`PRAGMA table_info(student_profiles)`).all() as { name: string }[];
  if (!profileCols.some((c) => c.name === 'onboarding_completed')) {
    db.exec(`ALTER TABLE student_profiles ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 1;`);
  }

  seedDemoAccountIfNeeded();
}

export function logActivity(
  studentId: number,
  action: string,
  entityType: 'internship' | 'skill' | 'certificate' | 'learning' | 'ai' | 'profile',
  entityTitle: string
): void {
  db.prepare(
    `INSERT INTO activity_logs (student_id, action, entity_type, entity_title) VALUES (?, ?, ?, ?)`
  ).run(studentId, action, entityType, entityTitle);
}

function seedDemoAccountIfNeeded(): void {
  const existingUser = db
    .prepare(`SELECT id FROM users WHERE email = ?`)
    .get('aarav.sharma@skillorbit.edu') as { id: number } | undefined;

  if (existingUser) {
    return;
  }

  const seedTx = db.transaction(() => {
    const passwordHash = hashPassword('SkillOrbit2026!');
    const userRes = db
      .prepare(`INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)`)
      .run('aarav_sharma', 'aarav.sharma@skillorbit.edu', passwordHash);
    const userId = Number(userRes.lastInsertRowid);

    const profileRes = db
      .prepare(
        `INSERT INTO student_profiles (
          user_id, full_name, college, branch, semester, graduation_year,
          career_goal, bio, github_url, linkedin_url, theme_preference, avatar_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        'Aarav Sharma',
        'National Institute of Technology',
        'Computer Science & Engineering',
        6,
        2027,
        'Full-Stack AI Engineer',
        'Third-year CS undergraduate building full-stack TypeScript applications, REST APIs, and applied LLM workflows.',
        'https://github.com/aarav-sharma-dev',
        'https://linkedin.com/in/aarav-sharma-cs',
        'dark',
        '/src/assets/images/avatar_student_demo_1795959891287.jpg'
      );
    const studentId = Number(profileRes.lastInsertRowid);

    const internships = [
      {
        company: 'Vercel Labs',
        role: 'Software Engineering Intern',
        location: 'Bengaluru, IN',
        work_mode: 'Hybrid',
        stipend: '₹45,000 / mo',
        applied_date: '2026-11-05',
        start_date: '2027-05-15',
        end_date: '2027-07-30',
        deadline: '2026-12-08',
        status: 'Interview',
        notes: 'Completed technical OA on React concurrency and Edge caching. System design round scheduled next week.',
        job_url: 'https://vercel.com/careers',
      },
      {
        company: 'Postman',
        role: 'API Platform Intern',
        location: 'Bengaluru, IN',
        work_mode: 'Hybrid',
        stipend: '₹40,000 / mo',
        applied_date: '2026-11-10',
        start_date: '2027-05-20',
        end_date: '2027-08-10',
        deadline: '2026-12-12',
        status: 'OA / Assessment',
        notes: 'OpenAPI schema parsing assessment due before Friday.',
        job_url: 'https://www.postman.com/company/careers/',
      },
      {
        company: 'Linear Systems',
        role: 'Frontend Product Intern',
        location: 'Remote',
        work_mode: 'Remote',
        stipend: '$2,800 / mo',
        applied_date: '2026-11-18',
        start_date: '2027-06-01',
        end_date: '2027-08-31',
        deadline: '2026-12-20',
        status: 'Applied',
        notes: 'Submitted portfolio with keyboard-first Kanban implementation.',
        job_url: 'https://linear.app/careers',
      },
      {
        company: 'Razorpay',
        role: 'Backend Engineering Intern',
        location: 'Bengaluru, IN',
        work_mode: 'On-site',
        stipend: '₹50,000 / mo',
        applied_date: '2026-10-14',
        start_date: '2027-01-10',
        end_date: '2027-06-10',
        deadline: '2026-11-28',
        status: 'Offer',
        notes: 'Received 6-month spring internship offer after 3 technical interviews on distributed locks and SQL indexing.',
        job_url: 'https://razorpay.com/jobs/',
      },
      {
        company: 'Anthropic Research Partner',
        role: 'Applied AI Intern',
        location: 'Remote',
        work_mode: 'Remote',
        stipend: '$3,200 / mo',
        applied_date: '',
        start_date: '2027-05-10',
        end_date: '2027-08-10',
        deadline: '2026-12-15',
        status: 'Saved',
        notes: 'Need to strengthen evaluation harnesses and vector indexing before applying.',
        job_url: 'https://www.anthropic.com/careers',
      },
    ];

    const insertInternship = db.prepare(
      `INSERT INTO internships (
        student_id, company, role, location, work_mode, stipend,
        applied_date, start_date, end_date, deadline, status, notes, job_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const item of internships) {
      insertInternship.run(
        studentId,
        item.company,
        item.role,
        item.location,
        item.work_mode,
        item.stipend,
        item.applied_date,
        item.start_date,
        item.end_date,
        item.deadline,
        item.status,
        item.notes,
        item.job_url
      );
    }

    const skills = [
      { name: 'TypeScript & React', category: 'Frontend', level: 'Advanced', progress: 88, weight: 95, notes: 'App Router, hooks, strict typing, accessible UI' },
      { name: 'Python & Django REST', category: 'Backend', level: 'Intermediate', progress: 74, weight: 90, notes: 'DRF viewsets, serializers, JWT/session auth' },
      { name: 'MySQL & Query Tuning', category: 'Database', level: 'Intermediate', progress: 70, weight: 85, notes: 'Composite indexes, normalization, transactions' },
      { name: 'Gemini & LLM Engineering', category: 'AI / ML', level: 'Intermediate', progress: 65, weight: 95, notes: 'Structured JSON outputs, prompt evaluation' },
      { name: 'Docker & CI/CD', category: 'Cloud & DevOps', level: 'Beginner', progress: 42, weight: 80, notes: 'Multi-stage builds and GitHub Actions pipelines' },
      { name: 'Data Structures & System Design', category: 'Core CS', level: 'Intermediate', progress: 78, weight: 90, notes: 'Trees, DP, caching, rate limiters' },
      { name: 'Tailwind CSS & Design Systems', category: 'Frontend', level: 'Advanced', progress: 90, weight: 75, notes: 'Responsive layouts, dark/light tokens' },
    ];

    const insertSkill = db.prepare(
      `INSERT INTO skills (student_id, name, category, level, progress, target_role_weight, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    for (const s of skills) {
      insertSkill.run(studentId, s.name, s.category, s.level, s.progress, s.weight, s.notes);
    }

    const certificates = [
      {
        title: 'Meta Back-End Developer Professional Certificate',
        issuer: 'Coursera / Meta',
        credential_id: 'META-BE-88412',
        credential_url: 'https://coursera.org/verify/META-BE-88412',
        completion_date: '2026-08-19',
        expiry_date: '',
        skills_covered: 'Python, Django, MySQL, REST APIs',
      },
      {
        title: 'AWS Academy Cloud Foundations',
        issuer: 'Amazon Web Services',
        credential_id: 'AWS-CF-49201',
        credential_url: 'https://www.credly.com/badges/demo-aws-cf',
        completion_date: '2026-09-25',
        expiry_date: '2029-09-25',
        skills_covered: 'EC2, S3, IAM, VPC Networking',
      },
      {
        title: 'Full-Stack TypeScript & Next.js Architecture',
        issuer: 'Frontend Masters',
        credential_id: 'FM-TS-3019',
        credential_url: 'https://frontendmasters.com',
        completion_date: '2026-10-14',
        expiry_date: '',
        skills_covered: 'TypeScript, Next.js App Router, Tailwind CSS',
      },
    ];

    const insertCert = db.prepare(
      `INSERT INTO certificates (
        student_id, title, issuer, credential_id, credential_url,
        completion_date, expiry_date, skills_covered
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const c of certificates) {
      insertCert.run(
        studentId,
        c.title,
        c.issuer,
        c.credential_id,
        c.credential_url,
        c.completion_date,
        c.expiry_date,
        c.skills_covered
      );
    }

    const courses = [
      {
        course_title: 'Designing Data-Intensive Applications (Study Track)',
        platform: 'Self-Paced Engineering Track',
        category: 'Database',
        progress_percent: 68,
        hours_completed: 20.5,
        total_hours: 30,
        status: 'In Progress',
        target_date: '2026-12-22',
      },
      {
        course_title: 'Production RAG & LLM Evaluation Pipelines',
        platform: 'DeepLearning.AI',
        category: 'AI / ML',
        progress_percent: 55,
        hours_completed: 8.5,
        total_hours: 15,
        status: 'In Progress',
        target_date: '2026-12-18',
      },
      {
        course_title: 'Docker & Kubernetes for Backend Engineers',
        platform: 'Udemy',
        category: 'Cloud & DevOps',
        progress_percent: 35,
        hours_completed: 6,
        total_hours: 18,
        status: 'In Progress',
        target_date: '2027-01-15',
      },
      {
        course_title: 'Django REST Framework & OpenAPI Mastery',
        platform: 'TestDriven.io',
        category: 'Backend',
        progress_percent: 100,
        hours_completed: 14,
        total_hours: 14,
        status: 'Completed',
        target_date: '2026-10-02',
      },
    ];

    const insertCourse = db.prepare(
      `INSERT INTO learning_progress (
        student_id, course_title, platform, category, progress_percent,
        hours_completed, total_hours, status, target_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const course of courses) {
      insertCourse.run(
        studentId,
        course.course_title,
        course.platform,
        course.category,
        course.progress_percent,
        course.hours_completed,
        course.total_hours,
        course.status,
        course.target_date
      );
    }

    const initialRecommendation = {
      career_goal: 'Full-Stack AI Engineer',
      source: 'rule_based_fallback',
      fallback_reason: 'Initial baseline roadmap generated on account setup. Run Live Gemini Analysis for fresh AI evaluation.',
      summary:
        'Strong frontend and backend fundamentals (TypeScript/React 88%, Django REST 74%). Closing containerization (Docker 42%) and LLM evaluation gaps will maximize readiness for Full-Stack AI Engineer internships.',
      readiness_score: 76,
      skill_gaps: [
        {
          skill: 'Docker & CI/CD',
          current_level: 'Beginner (42%)',
          target_level: 'Intermediate (75%+)',
          impact: 'High',
          reason: 'Production AI and backend teams expect containerized deployments and automated test pipelines.',
        },
        {
          skill: 'LLM Evaluation & Observability',
          current_level: 'Intermediate (65%)',
          target_level: 'Advanced (85%+)',
          impact: 'Critical',
          reason: 'Full-Stack AI roles evaluate structured output reliability, latency budgets, and hallucination checks.',
        },
      ],
      recommended_skills: [
        {
          name: 'Containerization & GitHub Actions',
          category: 'Cloud & DevOps',
          priority: 'High',
          estimated_hours: 14,
          reasoning: 'Directly boosts deployment readiness for Django + Next.js full-stack projects.',
          resources: ['Docker Official Docs', 'GitHub Actions Quickstart'],
        },
        {
          name: 'Structured LLM Pipelines & Eval Suites',
          category: 'AI / ML',
          priority: 'High',
          estimated_hours: 18,
          reasoning: 'Builds measurable proof of AI reliability for applied engineering interviews.',
          resources: ['Google Gemini API Structured Output Guide', 'DeepLearning.AI Evals'],
        },
        {
          name: 'Redis Caching & Rate Limiting',
          category: 'Backend',
          priority: 'Medium',
          estimated_hours: 10,
          reasoning: 'Complements your MySQL skills for high-throughput API system design rounds.',
          resources: ['Redis University RU101'],
        },
      ],
      roadmap_steps: [
        {
          phase: 'Phase 1',
          title: 'Containerize & Automate Full-Stack Builds',
          duration: 'Weeks 1–2',
          focus_skills: ['Docker & CI/CD', 'MySQL & Query Tuning'],
          action_steps: [
            'Write multi-stage Dockerfiles for frontend and API services.',
            'Set up automated lint, typecheck, and test workflows on pull requests.',
          ],
        },
        {
          phase: 'Phase 2',
          title: 'Harden Applied AI Evaluation Harness',
          duration: 'Weeks 3–4',
          focus_skills: ['Gemini & LLM Engineering', 'Structured JSON Validation'],
          action_steps: [
            'Finish the Production RAG & LLM Evaluation Pipelines course.',
            'Add schema validation tests and latency benchmarks to your portfolio project.',
          ],
        },
        {
          phase: 'Phase 3',
          title: 'Interview Readiness & System Design Mock Drills',
          duration: 'Weeks 5–6',
          focus_skills: ['Data Structures & System Design', 'Redis Caching'],
          action_steps: [
            'Complete 4 timed system design drills covering rate limiters and job queues.',
            'Update resume bullets with measurable API latency and accuracy metrics.',
          ],
        },
      ],
    };

    db.prepare(
      `INSERT INTO ai_recommendations (
        student_id, career_goal, source, fallback_reason, summary, readiness_score,
        skill_gaps_json, recommended_skills_json, roadmap_steps_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      studentId,
      initialRecommendation.career_goal,
      initialRecommendation.source,
      initialRecommendation.fallback_reason,
      initialRecommendation.summary,
      initialRecommendation.readiness_score,
      JSON.stringify(initialRecommendation.skill_gaps),
      JSON.stringify(initialRecommendation.recommended_skills),
      JSON.stringify(initialRecommendation.roadmap_steps)
    );

    logActivity(studentId, 'Received Offer', 'internship', 'Razorpay — Backend Engineering Intern');
    logActivity(studentId, 'Advanced to Interview', 'internship', 'Vercel Labs — Software Engineering Intern');
    logActivity(studentId, 'Updated proficiency to 88%', 'skill', 'TypeScript & React');
    logActivity(studentId, 'Earned credential', 'certificate', 'Full-Stack TypeScript & Next.js Architecture');
    logActivity(studentId, 'Completed course (100%)', 'learning', 'Django REST Framework & OpenAPI Mastery');
  });

  seedTx();
}
