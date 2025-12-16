-- Update courses table to support multiple meeting times
-- Drop the old table and recreate with new structure
DROP TABLE IF EXISTS public.courses CASCADE;

CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_title TEXT NOT NULL,
  color VARCHAR(7) NOT NULL DEFAULT '#CC99CC',
  course_type TEXT,
  instructor TEXT,
  location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create meeting_times table for multiple meeting times per course
CREATE TABLE IF NOT EXISTS public.meeting_times (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  days TEXT[] NOT NULL, -- Array of days: ['Mon', 'Tues', 'Wed', etc.]
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_meeting_times_course_id ON public.meeting_times(course_id);
