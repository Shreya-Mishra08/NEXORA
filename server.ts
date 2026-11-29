import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { generateCareerAnalysis } from './server/ai.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  signSessionToken,
} from './server/auth.ts';
import {
  db,
  hashPassword,
  initDatabase,
  logActivity,
  uploadsDir,
  verifyPassword,
} from './server/db.ts';
import { buildOpenApiSpec, buildPostmanCollection } from './server/openapi.ts';
import type {
  AIRecommendation,
  Certificate,
  Internship,
  InternshipStatus,
  LearningProgress,
  LearningStatus,
  Skill,
  SkillCategory,
  SkillLevel,
  StudentProfile,
  WorkMode,
} from './src/types/skillorbit.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_INTERNSHIP_STATUSES: InternshipStatus[] = [
  'Saved',
  'Applied',
  'OA / Assessment',
  'Interview',
  'Offer',
  'Rejected',
];
const ALLOWED_WORK_MODES: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];
const ALLOWED_SKILL_CATEGORIES: SkillCategory[] = [
  'Frontend',
  'Backend',
  'AI / ML',
  'Database',
  'Cloud & DevOps',
  'Core CS',
];
const ALLOWED_SKILL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const ALLOWED_LEARNING_STATUSES: LearningStatus[] = ['Not Started', 'In Progress', 'Completed'];

const ALLOWED_UPLOAD_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp']);

function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function getStudentProfileById(studentId: number): StudentProfile | null {
  const row = db
    .prepare(
      `SELECT sp.*, u.username, u.email
       FROM student_profiles sp
       JOIN users u ON u.id = sp.user_id
       WHERE sp.id = ?`
    )
    .get(studentId) as (Omit<StudentProfile, 'email_reminders' | 'weekly_digest' | 'onboarding_completed'> & {
    email_reminders: number;
    weekly_digest: number;
    onboarding_completed: number;
  }) | undefined;

  if (!row) return null;
  return {
    ...row,
    email_reminders: Boolean(row.email_reminders),
    weekly_digest: Boolean(row.weekly_digest),
    onboarding_completed: Boolean(row.onboarding_completed),
  };
}

function mapRecommendationRow(row: {
  id: number;
  student_id: number;
  career_goal: string;
  source: 'gemini' | 'rule_based_fallback';
  fallback_reason: string | null;
  summary: string;
  readiness_score: number;
  skill_gaps_json: string;
  recommended_skills_json: string;
  roadmap_steps_json: string;
  created_at: string;
}): AIRecommendation {
  return {
    id: row.id,
    student_id: row.student_id,
    career_goal: row.career_goal,
    source: row.source,
    fallback_reason: row.fallback_reason,
    summary: row.summary,
    readiness_score: row.readiness_score,
    skill_gaps: JSON.parse(row.skill_gaps_json),
    recommended_skills: JSON.parse(row.recommended_skills_json),
    roadmap_steps: JSON.parse(row.roadmap_steps_json),
    created_at: row.created_at,
  };
}

// Restricted CORS (allowlist configured APP_URL, preview URLs, and local dev origins; never wildcard on auth)
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  const appUrl = process.env.APP_URL?.trim();
  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://ais-dev-2aibkphrnnamqzaoqca2ta-569637715595.asia-southeast1.run.app',
    'https://ais-pre-2aibkphrnnamqzaoqca2ta-569637715595.asia-southeast1.run.app',
  ]);
  const envCors = process.env.CORS_ALLOWED_ORIGINS?.split(',') ?? [];
  for (const entry of envCors) {
    const trimmed = entry.trim();
    if (trimmed) {
      try {
        allowedOrigins.add(new URL(trimmed).origin);
      } catch {
        // ignore invalid origin
      }
    }
  }
  if (appUrl) {
    try {
      allowedOrigins.add(new URL(appUrl).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '2mb' }));

// Safe file upload storage with extension allowlist and randomized filenames
const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_UPLOAD_EXTENSIONS.has(ext) ? ext : '.bin';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const uploadMiddleware = multer({
  storage: uploadStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
      cb(new Error('Unsupported file type. Upload PDF, PNG, JPG, or WEBP files up to 5MB.'));
      return;
    }
    cb(null, true);
  },
});

// ==================== PUBLIC / DOCS ROUTES ====================

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'NEXORA' });
});

app.get('/api/openapi.json', (req: Request, res: Response) => {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  res.json(buildOpenApiSpec(`${proto}://${host}`));
});

app.get('/api/postman.json', (req: Request, res: Response) => {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  res.setHeader('Content-Disposition', 'attachment; filename="NEXORA_API.postman_collection.json"');
  res.json(buildPostmanCollection(`${proto}://${host}`));
});

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { full_name, email, username, password, college, branch, semester, graduation_year, career_goal } =
    req.body ?? {};

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
  const cleanPassword = typeof password === 'string' ? password : '';
  const cleanUsername =
    typeof username === 'string' && username.trim()
      ? username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '')
      : cleanEmail.split('@')[0]?.replace(/[^a-z0-9_.-]/g, '') || `student_${Date.now()}`;

  if (!cleanName || cleanName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (cleanPassword.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const existing = db
    .prepare(`SELECT id FROM users WHERE email = ? OR username = ?`)
    .get(cleanEmail, cleanUsername) as { id: number } | undefined;

  if (existing) {
    res.status(409).json({ error: 'An account with this email or username already exists.' });
    return;
  }

  try {
    const result = db.transaction(() => {
      const passwordHash = hashPassword(cleanPassword);
      const userInsert = db
        .prepare(`INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)`)
        .run(cleanUsername, cleanEmail, passwordHash);
      const userId = Number(userInsert.lastInsertRowid);

      const profileInsert = db
        .prepare(
          `INSERT INTO student_profiles (
            user_id, full_name, college, branch, semester, graduation_year, career_goal, theme_preference, onboarding_completed
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          userId,
          cleanName,
          typeof college === 'string' ? college.trim() : '',
          typeof branch === 'string' ? branch.trim() : 'Computer Science',
          Number.isFinite(Number(semester)) ? Math.min(12, Math.max(1, Number(semester))) : 6,
          Number.isFinite(Number(graduation_year)) ? Number(graduation_year) : 2027,
          typeof career_goal === 'string' && career_goal.trim()
            ? career_goal.trim()
            : 'Full-Stack Software Engineer',
          'dark',
          0
        );
      const studentId = Number(profileInsert.lastInsertRowid);
      logActivity(studentId, 'Created NEXORA workspace', 'profile', cleanName);
      return { userId, studentId };
    })();

    const token = signSessionToken({
      userId: result.userId,
      studentId: result.studentId,
      email: cleanEmail,
    });
    const profile = getStudentProfileById(result.studentId);
    res.status(201).json({ token, profile });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';

  if (!cleanEmail || !cleanPassword) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db
    .prepare(
      `SELECT u.id as user_id, u.email, u.password_hash, sp.id as student_id
       FROM users u
       JOIN student_profiles sp ON sp.user_id = u.id
       WHERE u.email = ? OR u.username = ?`
    )
    .get(cleanEmail, cleanEmail) as
    | { user_id: number; email: string; password_hash: string; student_id: number }
    | undefined;

  if (!user || !verifyPassword(cleanPassword, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signSessionToken({
    userId: user.user_id,
    studentId: user.student_id,
    email: user.email,
  });
  const profile = getStudentProfileById(user.student_id);
  res.json({ token, profile });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.json({ message: 'Signed out successfully.' });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const profile = getStudentProfileById(req.auth!.studentId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ profile });
});

app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  const cleanEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  const user = db.prepare(`SELECT id, email FROM users WHERE email = ?`).get(cleanEmail) as
    | { id: number; email: string }
    | undefined;

  if (user) {
    const code = String(crypto.randomInt(100000, 1000000));
    const tokenHash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    db.transaction(() => {
      db.prepare(`UPDATE password_reset_tokens SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL`).run(
        user.id
      );
      db.prepare(`INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)`).run(
        user.id,
        tokenHash,
        expiresAt
      );
    })();

    console.info(`[NEXORA Auth] Password recovery code for ${user.email}: ${code} (expires ${expiresAt})`);
  }

  res.json({
    message:
      'If an account exists for that email, a 6-digit recovery code has been issued (valid for 15 minutes).',
  });
});

app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  const cleanEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

  if (!cleanEmail || !/^\d{6}$/.test(code)) {
    res.status(400).json({ error: 'Valid email and 6-digit recovery code are required.' });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }

  const user = db
    .prepare(
      `SELECT u.id as user_id, sp.id as student_id
       FROM users u
       JOIN student_profiles sp ON sp.user_id = u.id
       WHERE u.email = ?`
    )
    .get(cleanEmail) as { user_id: number; student_id: number } | undefined;

  if (!user) {
    res.status(400).json({ error: 'Invalid or expired recovery code.' });
    return;
  }

  const tokenRow = db
    .prepare(
      `SELECT id, token_hash, attempts, expires_at
       FROM password_reset_tokens
       WHERE user_id = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`
    )
    .get(user.user_id) as
    | { id: number; token_hash: string; attempts: number; expires_at: string }
    | undefined;

  if (!tokenRow || tokenRow.attempts >= 5 || new Date(tokenRow.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Recovery code has expired or exceeded attempt limit. Request a new code.' });
    return;
  }

  const candidateHash = crypto.createHash('sha256').update(code).digest('hex');
  const valid = crypto.timingSafeEqual(
    Buffer.from(candidateHash, 'utf8'),
    Buffer.from(tokenRow.token_hash, 'utf8')
  );

  if (!valid) {
    db.prepare(`UPDATE password_reset_tokens SET attempts = attempts + 1 WHERE id = ?`).run(tokenRow.id);
    res.status(400).json({ error: 'Invalid recovery code.' });
    return;
  }

  const newHash = hashPassword(newPassword);
  db.transaction(() => {
    db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(newHash, user.user_id);
    db.prepare(`UPDATE password_reset_tokens SET used_at = datetime('now') WHERE id = ?`).run(tokenRow.id);
    logActivity(user.student_id, 'Reset password via recovery code', 'profile', cleanEmail);
  })();

  res.json({ message: 'Password updated successfully. You can now sign in with your new password.' });
});

app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { current_password, new_password } = req.body ?? {};
  const currentPassword = typeof current_password === 'string' ? current_password : '';
  const newPassword = typeof new_password === 'string' ? new_password : '';

  if (!currentPassword || newPassword.length < 8) {
    res.status(400).json({ error: 'Current password and a new password (8+ chars) are required.' });
    return;
  }

  const user = db.prepare(`SELECT id, password_hash FROM users WHERE id = ?`).get(req.auth!.userId) as
    | { id: number; password_hash: string }
    | undefined;

  if (!user || !verifyPassword(currentPassword, user.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(hashPassword(newPassword), user.id);
  logActivity(req.auth!.studentId, 'Updated account password', 'profile', req.auth!.email);
  res.json({ message: 'Password updated successfully.' });
});

app.post('/api/onboarding/complete', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const current = getStudentProfileById(studentId);
  if (!current) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const body = req.body ?? {};
  const careerGoal =
    typeof body.career_goal === 'string' && body.career_goal.trim()
      ? body.career_goal.trim()
      : current.career_goal;
  const branch = typeof body.branch === 'string' && body.branch.trim() ? body.branch.trim() : current.branch;
  const graduationYear =
    body.graduation_year !== undefined
      ? Math.min(2035, Math.max(2020, Number(body.graduation_year) || current.graduation_year))
      : current.graduation_year;

  const starterSkills = Array.isArray(body.skills) ? body.skills : [];
  const rawInternship = body.first_internship ?? body.internship;
  const firstInternship =
    rawInternship && typeof rawInternship === 'object' ? rawInternship : null;

  db.transaction(() => {
    db.prepare(
      `UPDATE student_profiles
       SET career_goal = ?, branch = ?, graduation_year = ?, onboarding_completed = 1, updated_at = datetime('now')
       WHERE id = ?`
    ).run(careerGoal, branch, graduationYear, studentId);

    const insertSkill = db.prepare(
      `INSERT INTO skills (student_id, name, category, level, progress, target_role_weight, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    for (const raw of starterSkills.slice(0, 12)) {
      if (!raw || typeof raw.name !== 'string' || !raw.name.trim()) continue;
      const category: SkillCategory = ALLOWED_SKILL_CATEGORIES.includes(raw.category)
        ? raw.category
        : 'Core CS';
      const level: SkillLevel = ALLOWED_SKILL_LEVELS.includes(raw.level) ? raw.level : 'Intermediate';
      const progress = Math.min(100, Math.max(0, Number(raw.progress) || 50));
      insertSkill.run(studentId, raw.name.trim(), category, level, progress, 80, '');
    }

    if (
      firstInternship &&
      typeof firstInternship.company === 'string' &&
      firstInternship.company.trim() &&
      typeof firstInternship.role === 'string' &&
      firstInternship.role.trim()
    ) {
      const status: InternshipStatus = ALLOWED_INTERNSHIP_STATUSES.includes(firstInternship.status)
        ? firstInternship.status
        : 'Saved';
      const workMode: WorkMode = ALLOWED_WORK_MODES.includes(firstInternship.work_mode)
        ? firstInternship.work_mode
        : 'Hybrid';
      db.prepare(
        `INSERT INTO internships (student_id, company, role, location, work_mode, deadline, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        studentId,
        firstInternship.company.trim(),
        firstInternship.role.trim(),
        typeof firstInternship.location === 'string' && firstInternship.location.trim()
          ? firstInternship.location.trim()
          : 'Remote',
        workMode,
        typeof firstInternship.deadline === 'string' ? firstInternship.deadline.trim() : '',
        status
      );
    }

    logActivity(studentId, 'Completed guided onboarding', 'profile', careerGoal);
  })();

  const updated = getStudentProfileById(studentId);
  res.json({ profile: updated });
});

app.delete('/api/account', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Password confirmation is required to delete your account.' });
    return;
  }

  const user = db.prepare(`SELECT id, password_hash FROM users WHERE id = ?`).get(req.auth!.userId) as
    | { id: number; password_hash: string }
    | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Password is incorrect.' });
    return;
  }

  const certFiles = db
    .prepare(`SELECT file_path FROM certificates WHERE student_id = ? AND file_path IS NOT NULL`)
    .all(req.auth!.studentId) as { file_path: string }[];

  for (const row of certFiles) {
    const resolvedPath = path.resolve(uploadsDir, path.basename(row.file_path));
    if (resolvedPath.startsWith(uploadsDir + path.sep) && fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
  }

  db.prepare(`DELETE FROM users WHERE id = ?`).run(user.id);
  res.json({ deleted: true });
});

// ==================== DASHBOARD SUMMARY ====================

app.get('/api/dashboard/summary', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const profile = getStudentProfileById(studentId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const internships = db
    .prepare(`SELECT * FROM internships WHERE student_id = ? ORDER BY deadline ASC, updated_at DESC`)
    .all(studentId) as Internship[];

  const skills = db
    .prepare(`SELECT * FROM skills WHERE student_id = ? ORDER BY progress DESC`)
    .all(studentId) as Skill[];

  const courses = db
    .prepare(`SELECT * FROM learning_progress WHERE student_id = ? ORDER BY updated_at DESC`)
    .all(studentId) as LearningProgress[];

  const certCountRow = db
    .prepare(`SELECT COUNT(*) as count FROM certificates WHERE student_id = ?`)
    .get(studentId) as { count: number };

  const activeApplications = internships.filter(
    (i) => i.status !== 'Saved' && i.status !== 'Rejected'
  ).length;
  const interviewOrOffer = internships.filter(
    (i) => i.status === 'Interview' || i.status === 'Offer'
  ).length;
  const offerCount = internships.filter((i) => i.status === 'Offer').length;

  const avgSkillProficiency =
    skills.length > 0
      ? Math.round(skills.reduce((sum, s) => sum + s.progress, 0) / skills.length)
      : 0;

  const avgLearningProgress =
    courses.length > 0
      ? Math.round(courses.reduce((sum, c) => sum + c.progress_percent, 0) / courses.length)
      : 0;

  const totalLearningHours = Number(
    courses.reduce((sum, c) => sum + (Number(c.hours_completed) || 0), 0).toFixed(1)
  );

  const internshipsByStatus = ALLOWED_INTERNSHIP_STATUSES.map((status) => ({
    status,
    count: internships.filter((i) => i.status === status).length,
  }));

  const categoryMap = new Map<string, { sum: number; count: number }>();
  for (const s of skills) {
    const entry = categoryMap.get(s.category) ?? { sum: 0, count: 0 };
    entry.sum += s.progress;
    entry.count += 1;
    categoryMap.set(s.category, entry);
  }
  const skillsByCategory = Array.from(categoryMap.entries()).map(([category, v]) => ({
    category,
    avg_progress: Math.round(v.sum / v.count),
    count: v.count,
  }));

  const upcomingDeadlines = internships
    .filter((i) => i.deadline && i.status !== 'Rejected' && i.status !== 'Offer')
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 5);

  const recentActivities = db
    .prepare(
      `SELECT * FROM activity_logs WHERE student_id = ? ORDER BY id DESC LIMIT 8`
    )
    .all(studentId);

  const latestRecRow = db
    .prepare(
      `SELECT * FROM ai_recommendations WHERE student_id = ? ORDER BY id DESC LIMIT 1`
    )
    .get(studentId) as Parameters<typeof mapRecommendationRow>[0] | undefined;

  res.json({
    profile,
    metrics: {
      total_internships: internships.length,
      active_applications: activeApplications,
      interview_or_offer_count: interviewOrOffer,
      offer_count: offerCount,
      total_skills: skills.length,
      avg_skill_proficiency: avgSkillProficiency,
      certificates_count: certCountRow.count,
      courses_count: courses.length,
      avg_learning_progress: avgLearningProgress,
      total_learning_hours: totalLearningHours,
    },
    internships_by_status: internshipsByStatus,
    skills_by_category: skillsByCategory,
    upcoming_deadlines: upcomingDeadlines,
    recent_activities: recentActivities,
    latest_recommendation: latestRecRow ? mapRecommendationRow(latestRecRow) : null,
  });
});

// ==================== PROFILE ROUTES ====================

app.get('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const profile = getStudentProfileById(req.auth!.studentId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ profile });
});

app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const current = getStudentProfileById(studentId);
  if (!current) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const body = req.body ?? {};
  const fullName =
    typeof body.full_name === 'string' && body.full_name.trim().length >= 2
      ? body.full_name.trim()
      : current.full_name;
  const college = typeof body.college === 'string' ? body.college.trim() : current.college;
  const branch = typeof body.branch === 'string' ? body.branch.trim() : current.branch;
  const semester =
    body.semester !== undefined
      ? Math.min(12, Math.max(1, Number(body.semester) || current.semester))
      : current.semester;
  const graduationYear =
    body.graduation_year !== undefined
      ? Math.min(2035, Math.max(2020, Number(body.graduation_year) || current.graduation_year))
      : current.graduation_year;
  const careerGoal =
    typeof body.career_goal === 'string' && body.career_goal.trim()
      ? body.career_goal.trim()
      : current.career_goal;
  const bio = typeof body.bio === 'string' ? body.bio.trim() : current.bio;
  const githubUrl =
    body.github_url !== undefined ? sanitizeHttpUrl(body.github_url) : current.github_url;
  const linkedinUrl =
    body.linkedin_url !== undefined ? sanitizeHttpUrl(body.linkedin_url) : current.linkedin_url;
  const themePreference =
    body.theme_preference === 'light' || body.theme_preference === 'dark'
      ? body.theme_preference
      : current.theme_preference;
  const emailReminders =
    typeof body.email_reminders === 'boolean' ? body.email_reminders : current.email_reminders;
  const weeklyDigest =
    typeof body.weekly_digest === 'boolean' ? body.weekly_digest : current.weekly_digest;
  const onboardingCompleted =
    typeof body.onboarding_completed === 'boolean'
      ? body.onboarding_completed
      : current.onboarding_completed;

  db.prepare(
    `UPDATE student_profiles
     SET full_name = ?, college = ?, branch = ?, semester = ?, graduation_year = ?,
         career_goal = ?, bio = ?, github_url = ?, linkedin_url = ?,
         theme_preference = ?, email_reminders = ?, weekly_digest = ?, onboarding_completed = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    fullName,
    college,
    branch,
    semester,
    graduationYear,
    careerGoal,
    bio,
    githubUrl,
    linkedinUrl,
    themePreference,
    emailReminders ? 1 : 0,
    weeklyDigest ? 1 : 0,
    onboardingCompleted ? 1 : 0,
    studentId
  );

  if (body.career_goal && body.career_goal !== current.career_goal) {
    logActivity(studentId, 'Updated career goal', 'profile', careerGoal);
  }

  const updated = getStudentProfileById(studentId);
  res.json({ profile: updated });
});

// ==================== INTERNSHIPS ROUTES ====================

app.get('/api/internships', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 50));

  const conditions: string[] = ['student_id = ?'];
  const params: (string | number)[] = [studentId];

  if (status && status !== 'All') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (search) {
    conditions.push('(company LIKE ? OR role LIKE ? OR location LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const whereSql = conditions.join(' AND ');
  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM internships WHERE ${whereSql}`)
    .get(...params) as { total: number };

  const offset = (page - 1) * pageSize;
  const items = db
    .prepare(
      `SELECT * FROM internships WHERE ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, offset) as Internship[];

  res.json({
    items,
    total: totalRow.total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalRow.total / pageSize)),
  });
});

app.post('/api/internships', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const body = req.body ?? {};
  const company = typeof body.company === 'string' ? body.company.trim() : '';
  const role = typeof body.role === 'string' ? body.role.trim() : '';

  if (!company || !role) {
    res.status(400).json({ error: 'Company and role are required.' });
    return;
  }

  const status: InternshipStatus = ALLOWED_INTERNSHIP_STATUSES.includes(body.status)
    ? body.status
    : 'Saved';
  const workMode: WorkMode = ALLOWED_WORK_MODES.includes(body.work_mode) ? body.work_mode : 'Hybrid';

  const insert = db
    .prepare(
      `INSERT INTO internships (
        student_id, company, role, location, work_mode, stipend,
        applied_date, start_date, end_date, deadline, status, notes, job_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      studentId,
      company,
      role,
      typeof body.location === 'string' ? body.location.trim() : 'Remote',
      workMode,
      typeof body.stipend === 'string' ? body.stipend.trim() : '',
      typeof body.applied_date === 'string' ? body.applied_date.trim() : '',
      typeof body.start_date === 'string' ? body.start_date.trim() : '',
      typeof body.end_date === 'string' ? body.end_date.trim() : '',
      typeof body.deadline === 'string' ? body.deadline.trim() : '',
      status,
      typeof body.notes === 'string' ? body.notes.trim() : '',
      sanitizeHttpUrl(body.job_url)
    );

  const created = db
    .prepare(`SELECT * FROM internships WHERE id = ? AND student_id = ?`)
    .get(Number(insert.lastInsertRowid), studentId) as Internship;

  logActivity(studentId, `Added internship (${status})`, 'internship', `${company} — ${role}`);
  res.status(201).json({ item: created });
});

app.patch('/api/internships/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT * FROM internships WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Internship | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Internship not found.' });
    return;
  }

  const body = req.body ?? {};
  const company =
    typeof body.company === 'string' && body.company.trim() ? body.company.trim() : existing.company;
  const role =
    typeof body.role === 'string' && body.role.trim() ? body.role.trim() : existing.role;
  const status: InternshipStatus = ALLOWED_INTERNSHIP_STATUSES.includes(body.status)
    ? body.status
    : existing.status;
  const workMode: WorkMode = ALLOWED_WORK_MODES.includes(body.work_mode)
    ? body.work_mode
    : existing.work_mode;

  db.prepare(
    `UPDATE internships
     SET company = ?, role = ?, location = ?, work_mode = ?, stipend = ?,
         applied_date = ?, start_date = ?, end_date = ?, deadline = ?,
         status = ?, notes = ?, job_url = ?, updated_at = datetime('now')
     WHERE id = ? AND student_id = ?`
  ).run(
    company,
    role,
    typeof body.location === 'string' ? body.location.trim() : existing.location,
    workMode,
    typeof body.stipend === 'string' ? body.stipend.trim() : existing.stipend,
    typeof body.applied_date === 'string' ? body.applied_date.trim() : existing.applied_date,
    typeof body.start_date === 'string' ? body.start_date.trim() : existing.start_date,
    typeof body.end_date === 'string' ? body.end_date.trim() : existing.end_date,
    typeof body.deadline === 'string' ? body.deadline.trim() : existing.deadline,
    status,
    typeof body.notes === 'string' ? body.notes.trim() : existing.notes,
    body.job_url !== undefined ? sanitizeHttpUrl(body.job_url) : existing.job_url,
    id,
    studentId
  );

  if (status !== existing.status) {
    logActivity(studentId, `Moved to ${status}`, 'internship', `${company} — ${role}`);
  }

  const updated = db
    .prepare(`SELECT * FROM internships WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Internship;
  res.json({ item: updated });
});

app.delete('/api/internships/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT * FROM internships WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Internship | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Internship not found.' });
    return;
  }

  db.prepare(`DELETE FROM internships WHERE id = ? AND student_id = ?`).run(id, studentId);
  logActivity(studentId, 'Removed internship', 'internship', `${existing.company} — ${existing.role}`);
  res.json({ deleted: true, id });
});

// ==================== SKILLS ROUTES ====================

app.get('/api/skills', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const conditions: string[] = ['student_id = ?'];
  const params: (string | number)[] = [studentId];

  if (category && category !== 'All') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (search) {
    conditions.push('(name LIKE ? OR notes LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const items = db
    .prepare(`SELECT * FROM skills WHERE ${conditions.join(' AND ')} ORDER BY progress DESC, id DESC`)
    .all(...params) as Skill[];

  res.json({ items });
});

app.post('/api/skills', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Skill name is required.' });
    return;
  }

  const category: SkillCategory = ALLOWED_SKILL_CATEGORIES.includes(body.category)
    ? body.category
    : 'Core CS';
  const level: SkillLevel = ALLOWED_SKILL_LEVELS.includes(body.level) ? body.level : 'Beginner';
  const progress = Math.min(100, Math.max(0, Number(body.progress) || 0));
  const weight = Math.min(100, Math.max(10, Number(body.target_role_weight) || 80));

  const insert = db
    .prepare(
      `INSERT INTO skills (student_id, name, category, level, progress, target_role_weight, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      studentId,
      name,
      category,
      level,
      progress,
      weight,
      typeof body.notes === 'string' ? body.notes.trim() : ''
    );

  const created = db
    .prepare(`SELECT * FROM skills WHERE id = ? AND student_id = ?`)
    .get(Number(insert.lastInsertRowid), studentId) as Skill;

  logActivity(studentId, `Added skill (${level})`, 'skill', name);
  res.status(201).json({ item: created });
});

app.patch('/api/skills/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT * FROM skills WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Skill | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Skill not found.' });
    return;
  }

  const body = req.body ?? {};
  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name;
  const category: SkillCategory = ALLOWED_SKILL_CATEGORIES.includes(body.category)
    ? body.category
    : existing.category;
  const level: SkillLevel = ALLOWED_SKILL_LEVELS.includes(body.level) ? body.level : existing.level;
  const progress =
    body.progress !== undefined
      ? Math.min(100, Math.max(0, Number(body.progress) || 0))
      : existing.progress;
  const weight =
    body.target_role_weight !== undefined
      ? Math.min(100, Math.max(10, Number(body.target_role_weight) || existing.target_role_weight))
      : existing.target_role_weight;

  db.prepare(
    `UPDATE skills
     SET name = ?, category = ?, level = ?, progress = ?, target_role_weight = ?, notes = ?, updated_at = datetime('now')
     WHERE id = ? AND student_id = ?`
  ).run(
    name,
    category,
    level,
    progress,
    weight,
    typeof body.notes === 'string' ? body.notes.trim() : existing.notes,
    id,
    studentId
  );

  if (progress !== existing.progress || level !== existing.level) {
    logActivity(studentId, `Updated proficiency to ${progress}%`, 'skill', name);
  }

  const updated = db
    .prepare(`SELECT * FROM skills WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Skill;
  res.json({ item: updated });
});

app.delete('/api/skills/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT * FROM skills WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Skill | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Skill not found.' });
    return;
  }

  db.prepare(`DELETE FROM skills WHERE id = ? AND student_id = ?`).run(id, studentId);
  logActivity(studentId, 'Removed skill', 'skill', existing.name);
  res.json({ deleted: true, id });
});

// ==================== CERTIFICATES ROUTES ====================

app.get('/api/certificates', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const items = db
    .prepare(`SELECT * FROM certificates WHERE student_id = ? ORDER BY completion_date DESC, id DESC`)
    .all(studentId) as Certificate[];
  res.json({ items });
});

app.post(
  '/api/certificates',
  requireAuth,
  (req: Request, res: Response, next: NextFunction) => {
    uploadMiddleware.single('certificate_file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'File upload failed.' });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res: Response) => {
    const studentId = req.auth!.studentId;
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const issuer = typeof body.issuer === 'string' ? body.issuer.trim() : '';

    if (!title || !issuer) {
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      res.status(400).json({ error: 'Certificate title and issuer are required.' });
      return;
    }

    const filePath = req.file ? req.file.filename : null;
    const fileName = req.file ? req.file.originalname : null;

    const insert = db
      .prepare(
        `INSERT INTO certificates (
          student_id, title, issuer, credential_id, credential_url,
          completion_date, expiry_date, file_path, file_name, skills_covered
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        studentId,
        title,
        issuer,
        typeof body.credential_id === 'string' ? body.credential_id.trim() : '',
        sanitizeHttpUrl(body.credential_url),
        typeof body.completion_date === 'string' ? body.completion_date.trim() : '',
        typeof body.expiry_date === 'string' ? body.expiry_date.trim() : '',
        filePath,
        fileName,
        typeof body.skills_covered === 'string' ? body.skills_covered.trim() : ''
      );

    const created = db
      .prepare(`SELECT * FROM certificates WHERE id = ? AND student_id = ?`)
      .get(Number(insert.lastInsertRowid), studentId) as Certificate;

    logActivity(studentId, 'Added certificate', 'certificate', title);
    res.status(201).json({ item: created });
  }
);

app.get('/api/certificates/:id/file', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const cert = db
    .prepare(`SELECT * FROM certificates WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Certificate | undefined;

  if (!cert || !cert.file_path) {
    res.status(404).json({ error: 'Certificate file not found.' });
    return;
  }

  const resolvedPath = path.resolve(uploadsDir, path.basename(cert.file_path));
  if (!resolvedPath.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'File unavailable.' });
    return;
  }

  res.setHeader('Content-Disposition', `inline; filename="${(cert.file_name || 'certificate').replace(/"/g, '')}"`);
  res.sendFile(resolvedPath);
});

app.delete('/api/certificates/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT * FROM certificates WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as Certificate | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Certificate not found.' });
    return;
  }

  if (existing.file_path) {
    const resolvedPath = path.resolve(uploadsDir, path.basename(existing.file_path));
    if (resolvedPath.startsWith(uploadsDir + path.sep) && fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
  }

  db.prepare(`DELETE FROM certificates WHERE id = ? AND student_id = ?`).run(id, studentId);
  logActivity(studentId, 'Removed certificate', 'certificate', existing.title);
  res.json({ deleted: true, id });
});

// ==================== LEARNING PROGRESS ROUTES ====================

app.get('/api/learning', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const items = db
    .prepare(`SELECT * FROM learning_progress WHERE student_id = ? ORDER BY updated_at DESC, id DESC`)
    .all(studentId) as LearningProgress[];
  res.json({ items });
});

app.post('/api/learning', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const body = req.body ?? {};
  const courseTitle = typeof body.course_title === 'string' ? body.course_title.trim() : '';
  const platform = typeof body.platform === 'string' ? body.platform.trim() : '';

  if (!courseTitle || !platform) {
    res.status(400).json({ error: 'Course title and platform are required.' });
    return;
  }

  const category: SkillCategory = ALLOWED_SKILL_CATEGORIES.includes(body.category)
    ? body.category
    : 'Core CS';
  const progressPercent = Math.min(100, Math.max(0, Number(body.progress_percent) || 0));
  const totalHours = Math.max(1, Number(body.total_hours) || 10);
  const hoursCompleted = Math.min(totalHours, Math.max(0, Number(body.hours_completed) || 0));
  const status: LearningStatus = ALLOWED_LEARNING_STATUSES.includes(body.status)
    ? body.status
    : progressPercent >= 100
      ? 'Completed'
      : progressPercent > 0
        ? 'In Progress'
        : 'Not Started';

  const insert = db
    .prepare(
      `INSERT INTO learning_progress (
        student_id, course_title, platform, category, progress_percent,
        hours_completed, total_hours, status, target_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      studentId,
      courseTitle,
      platform,
      category,
      progressPercent,
      hoursCompleted,
      totalHours,
      status,
      typeof body.target_date === 'string' ? body.target_date.trim() : ''
    );

  const created = db
    .prepare(`SELECT * FROM learning_progress WHERE id = ? AND student_id = ?`)
    .get(Number(insert.lastInsertRowid), studentId) as LearningProgress;

  logActivity(studentId, 'Enrolled in course', 'learning', courseTitle);
  res.status(201).json({ item: created });
});

app.patch('/api/learning/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT * FROM learning_progress WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as LearningProgress | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Learning course not found.' });
    return;
  }

  const body = req.body ?? {};
  const progressPercent =
    body.progress_percent !== undefined
      ? Math.min(100, Math.max(0, Number(body.progress_percent) || 0))
      : existing.progress_percent;
  const totalHours =
    body.total_hours !== undefined
      ? Math.max(1, Number(body.total_hours) || existing.total_hours)
      : existing.total_hours;
  const hoursCompleted =
    body.hours_completed !== undefined
      ? Math.min(totalHours, Math.max(0, Number(body.hours_completed) || 0))
      : existing.hours_completed;
  const status: LearningStatus = ALLOWED_LEARNING_STATUSES.includes(body.status)
    ? body.status
    : progressPercent >= 100
      ? 'Completed'
      : progressPercent > 0
        ? 'In Progress'
        : 'Not Started';

  db.prepare(
    `UPDATE learning_progress
     SET course_title = ?, platform = ?, category = ?, progress_percent = ?,
         hours_completed = ?, total_hours = ?, status = ?, target_date = ?, updated_at = datetime('now')
     WHERE id = ? AND student_id = ?`
  ).run(
    typeof body.course_title === 'string' && body.course_title.trim()
      ? body.course_title.trim()
      : existing.course_title,
    typeof body.platform === 'string' && body.platform.trim()
      ? body.platform.trim()
      : existing.platform,
    ALLOWED_SKILL_CATEGORIES.includes(body.category) ? body.category : existing.category,
    progressPercent,
    hoursCompleted,
    totalHours,
    status,
    typeof body.target_date === 'string' ? body.target_date.trim() : existing.target_date,
    id,
    studentId
  );

  if (progressPercent === 100 && existing.progress_percent < 100) {
    logActivity(studentId, 'Completed course (100%)', 'learning', existing.course_title);
  }

  const updated = db
    .prepare(`SELECT * FROM learning_progress WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as LearningProgress;
  res.json({ item: updated });
});

app.delete('/api/learning/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const id = Number(req.params.id);
  const existing = db
    .prepare(`SELECT * FROM learning_progress WHERE id = ? AND student_id = ?`)
    .get(id, studentId) as LearningProgress | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Learning course not found.' });
    return;
  }

  db.prepare(`DELETE FROM learning_progress WHERE id = ? AND student_id = ?`).run(id, studentId);
  logActivity(studentId, 'Removed course', 'learning', existing.course_title);
  res.json({ deleted: true, id });
});

// ==================== AI CAREER COACH ROUTES ====================

app.get('/api/ai/recommendations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const rows = db
    .prepare(`SELECT * FROM ai_recommendations WHERE student_id = ? ORDER BY id DESC LIMIT 15`)
    .all(studentId) as Parameters<typeof mapRecommendationRow>[0][];
  res.json({ items: rows.map(mapRecommendationRow) });
});

app.post('/api/ai/recommend', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.auth!.studentId;
  const profile = getStudentProfileById(studentId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const customGoal =
    typeof req.body?.career_goal === 'string' && req.body.career_goal.trim()
      ? req.body.career_goal.trim()
      : profile.career_goal;

  const skills = db
    .prepare(`SELECT * FROM skills WHERE student_id = ?`)
    .all(studentId) as Skill[];
  const courses = db
    .prepare(`SELECT * FROM learning_progress WHERE student_id = ?`)
    .all(studentId) as LearningProgress[];

  const analysis = await generateCareerAnalysis(
    {
      career_goal: customGoal,
      branch: profile.branch,
      semester: profile.semester,
    },
    skills,
    courses
  );

  const insert = db
    .prepare(
      `INSERT INTO ai_recommendations (
        student_id, career_goal, source, fallback_reason, summary, readiness_score,
        skill_gaps_json, recommended_skills_json, roadmap_steps_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      studentId,
      customGoal,
      analysis.source,
      analysis.fallback_reason,
      analysis.summary,
      analysis.readiness_score,
      JSON.stringify(analysis.skill_gaps),
      JSON.stringify(analysis.recommended_skills),
      JSON.stringify(analysis.roadmap_steps)
    );

  const row = db
    .prepare(`SELECT * FROM ai_recommendations WHERE id = ?`)
    .get(Number(insert.lastInsertRowid)) as Parameters<typeof mapRecommendationRow>[0];

  logActivity(
    studentId,
    analysis.source === 'gemini' ? 'Generated Gemini AI roadmap' : 'Generated rule-based roadmap',
    'ai',
    customGoal
  );

  res.status(201).json({ item: mapRecommendationRow(row) });
});

// ==================== VITE / STATIC SERVER SETUP ====================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
