export type ThemeMode = 'dark' | 'light';

export type InternshipStatus =
  | 'Saved'
  | 'Applied'
  | 'OA / Assessment'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type SkillCategory =
  | 'Frontend'
  | 'Backend'
  | 'AI / ML'
  | 'Database'
  | 'Cloud & DevOps'
  | 'Core CS';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type LearningStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface StudentProfile {
  id: number;
  user_id: number;
  username: string;
  email: string;
  full_name: string;
  college: string;
  branch: string;
  semester: number;
  graduation_year: number;
  career_goal: string;
  bio: string;
  github_url: string;
  linkedin_url: string;
  theme_preference: ThemeMode;
  email_reminders: boolean;
  weekly_digest: boolean;
  onboarding_completed: boolean;
  avatar_url: string;
  updated_at: string;
}

export interface Internship {
  id: number;
  student_id: number;
  company: string;
  role: string;
  location: string;
  work_mode: WorkMode;
  stipend: string;
  applied_date: string;
  start_date: string;
  end_date: string;
  deadline: string;
  status: InternshipStatus;
  notes: string;
  job_url: string;
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: number;
  student_id: number;
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  progress: number;
  target_role_weight: number;
  notes: string;
  updated_at: string;
}

export interface Certificate {
  id: number;
  student_id: number;
  title: string;
  issuer: string;
  credential_id: string;
  credential_url: string;
  completion_date: string;
  expiry_date: string;
  file_path: string | null;
  file_name: string | null;
  skills_covered: string;
  created_at: string;
}

export interface LearningProgress {
  id: number;
  student_id: number;
  course_title: string;
  platform: string;
  category: SkillCategory;
  progress_percent: number;
  hours_completed: number;
  total_hours: number;
  status: LearningStatus;
  target_date: string;
  updated_at: string;
}

export interface SkillGapItem {
  skill: string;
  current_level: string;
  target_level: string;
  impact: 'Critical' | 'High' | 'Moderate';
  reason: string;
}

export interface RecommendedSkillItem {
  name: string;
  category: SkillCategory;
  priority: 'High' | 'Medium' | 'Low';
  estimated_hours: number;
  reasoning: string;
  resources: string[];
}

export interface RoadmapStep {
  phase: string;
  title: string;
  duration: string;
  focus_skills: string[];
  action_steps: string[];
}

export interface AIRecommendation {
  id: number;
  student_id: number;
  career_goal: string;
  source: 'gemini' | 'rule_based_fallback';
  fallback_reason: string | null;
  summary: string;
  readiness_score: number;
  skill_gaps: SkillGapItem[];
  recommended_skills: RecommendedSkillItem[];
  roadmap_steps: RoadmapStep[];
  created_at: string;
}

export interface ActivityLog {
  id: number;
  student_id: number;
  action: string;
  entity_type: 'internship' | 'skill' | 'certificate' | 'learning' | 'ai' | 'profile';
  entity_title: string;
  created_at: string;
}

export interface DashboardSummary {
  profile: StudentProfile;
  metrics: {
    total_internships: number;
    active_applications: number;
    interview_or_offer_count: number;
    offer_count: number;
    total_skills: number;
    avg_skill_proficiency: number;
    certificates_count: number;
    courses_count: number;
    avg_learning_progress: number;
    total_learning_hours: number;
  };
  internships_by_status: { status: InternshipStatus; count: number }[];
  skills_by_category: { category: string; avg_progress: number; count: number }[];
  upcoming_deadlines: Internship[];
  recent_activities: ActivityLog[];
  latest_recommendation: AIRecommendation | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
