-- Database schema for Wiki CUSAT (Supabase / PostgreSQL).
-- These table names match the writes performed by
-- Wiki-Cusat/chatbot/backend/main.py.

-- 1. Core profile row, keyed by the Supabase Auth user id.
CREATE TABLE IF NOT EXISTS profile_users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('student', 'teacher', 'alumnus', 'outsider')),
    linkedin_url TEXT,
    github_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Student & alumni details.
CREATE TABLE IF NOT EXISTS student_details (
    id UUID PRIMARY KEY REFERENCES profile_users(id) ON DELETE CASCADE,
    student_id VARCHAR(50) UNIQUE,
    department VARCHAR(100),
    branch VARCHAR(100),
    semester INTEGER,
    graduation_year INTEGER,
    clubs TEXT[]
);

-- 3. Teacher details.
CREATE TABLE IF NOT EXISTS teacher_details (
    id UUID PRIMARY KEY REFERENCES profile_users(id) ON DELETE CASCADE,
    employee_id VARCHAR(50) UNIQUE,
    department VARCHAR(100),
    specialization TEXT,
    qualification TEXT,
    research_papers TEXT
);

-- Indices for lookups used by the profile page.
CREATE INDEX IF NOT EXISTS idx_profile_users_role ON profile_users(role);
CREATE INDEX IF NOT EXISTS idx_student_details_dept ON student_details(department);
CREATE INDEX IF NOT EXISTS idx_teacher_details_dept ON teacher_details(department);

-- Row level security: users may read profiles, but only edit their own row.
ALTER TABLE profile_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles are readable" ON profile_users FOR SELECT USING (true);
CREATE POLICY "own profile update" ON profile_users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON profile_users FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "student details readable" ON student_details FOR SELECT USING (true);
CREATE POLICY "own student details" ON student_details FOR ALL USING (auth.uid() = id);

CREATE POLICY "teacher details readable" ON teacher_details FOR SELECT USING (true);
CREATE POLICY "own teacher details" ON teacher_details FOR ALL USING (auth.uid() = id);
