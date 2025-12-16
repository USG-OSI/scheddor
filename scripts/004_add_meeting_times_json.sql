-- Add meeting_times column to courses table to support multiple meeting times
ALTER TABLE courses ADD COLUMN IF NOT EXISTS meeting_times JSONB DEFAULT '[]'::jsonb;

-- Update existing courses to convert single meeting time to array format
UPDATE courses 
SET meeting_times = jsonb_build_array(
  jsonb_build_object(
    'days', ARRAY[day_of_week],
    'start_time', start_time::text,
    'end_time', end_time::text
  )
)
WHERE meeting_times = '[]'::jsonb AND day_of_week IS NOT NULL;

-- Add course_type field for optional course type (Lab, Lecture, etc.)
ALTER TABLE courses ADD COLUMN IF NOT EXISTS course_type TEXT;
