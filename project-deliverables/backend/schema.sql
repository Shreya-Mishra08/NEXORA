-- SkillOrbit AI — MySQL 8 Relational Schema

CREATE DATABASE IF NOT EXISTS skillorbit_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE skillorbit_db;

CREATE TABLE IF NOT EXISTS student_profiles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  college VARCHAR(200) NOT NULL DEFAULT '',
  branch VARCHAR(150) NOT NULL DEFAULT '',
  semester TINYINT UNSIGNED NOT NULL DEFAULT 6,
  graduation_year SMALLINT UNSIGNED NOT NULL DEFAULT 2027,
  career_goal VARCHAR(200) NOT NULL DEFAULT 'Full-Stack Software Engineer',
  bio TEXT NOT NULL,
  github_url VARCHAR(300) NOT NULL DEFAULT '',
  linkedin_url VARCHAR(300) NOT NULL DEFAULT '',
  theme_preference ENUM('dark', 'light') NOT NULL DEFAULT 'dark',
  email_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  weekly_digest BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS internships (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT NOT NULL,
  company VARCHAR(160) NOT NULL,
  role VARCHAR(160) NOT NULL,
  location VARCHAR(120) NOT NULL DEFAULT 'Remote',
  work_mode ENUM('Remote', 'Hybrid', 'On-site') NOT NULL DEFAULT 'Hybrid',
  stipend VARCHAR(80) NOT NULL DEFAULT '',
  applied_date DATE NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  deadline DATE NULL,
  status ENUM('Saved', 'Applied', 'OA / Assessment', 'Interview', 'Offer', 'Rejected') NOT NULL DEFAULT 'Saved',
  notes TEXT NOT NULL,
  job_url VARCHAR(300) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_internship_student FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
  INDEX idx_internships_student_status (student_id, status)
);

CREATE TABLE IF NOT EXISTS skills (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT NOT NULL,
  name VARCHAR(140) NOT NULL,
  category ENUM('Frontend', 'Backend', 'AI / ML', 'Database', 'Cloud & DevOps', 'Core CS') NOT NULL DEFAULT 'Core CS',
  level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL DEFAULT 'Beginner',
  progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
  target_role_weight TINYINT UNSIGNED NOT NULL DEFAULT 80,
  notes TEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_skill_student FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
  INDEX idx_skills_student_category (student_id, category)
);

CREATE TABLE IF NOT EXISTS certificates (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  issuer VARCHAR(160) NOT NULL,
  credential_id VARCHAR(120) NOT NULL DEFAULT '',
  credential_url VARCHAR(300) NOT NULL DEFAULT '',
  completion_date DATE NULL,
  expiry_date DATE NULL,
  file_path VARCHAR(300) NULL,
  skills_covered VARCHAR(300) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cert_student FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS learning_progress (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT NOT NULL,
  course_title VARCHAR(200) NOT NULL,
  platform VARCHAR(140) NOT NULL,
  category ENUM('Frontend', 'Backend', 'AI / ML', 'Database', 'Cloud & DevOps', 'Core CS') NOT NULL DEFAULT 'Core CS',
  progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
  hours_completed DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
  total_hours DECIMAL(6, 2) NOT NULL DEFAULT 10.00,
  status ENUM('Not Started', 'In Progress', 'Completed') NOT NULL DEFAULT 'In Progress',
  target_date DATE NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_learning_student FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_recommendations (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT NOT NULL,
  career_goal VARCHAR(200) NOT NULL,
  source ENUM('gemini', 'rule_based_fallback') NOT NULL,
  fallback_reason TEXT NULL,
  summary TEXT NOT NULL,
  readiness_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
  skill_gaps_json JSON NOT NULL,
  recommended_skills_json JSON NOT NULL,
  roadmap_steps_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_student FOREIGN KEY (student_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);
