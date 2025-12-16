-- Drop RLS policies since we removed authentication
DROP POLICY IF EXISTS "Users can view their own courses" ON courses;
DROP POLICY IF EXISTS "Users can insert their own courses" ON courses;
DROP POLICY IF EXISTS "Users can update their own courses" ON courses;
DROP POLICY IF EXISTS "Users can delete their own courses" ON courses;

-- Disable RLS
ALTER TABLE courses DISABLE ROW LEVEL SECURITY;

-- Remove user_id since we don't have authentication
ALTER TABLE courses DROP COLUMN IF EXISTS user_id;

-- Add course_type if it doesn't exist
ALTER TABLE courses ADD COLUMN IF NOT EXISTS course_type text;

-- Add a meeting_times JSONB column to store multiple meeting times
ALTER TABLE courses ADD COLUMN IF NOT EXISTS meeting_times jsonb;
