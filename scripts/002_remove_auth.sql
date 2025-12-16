-- Remove RLS policies
DROP POLICY IF EXISTS "Users can view their own courses" ON public.courses;
DROP POLICY IF EXISTS "Users can insert their own courses" ON public.courses;
DROP POLICY IF EXISTS "Users can update their own courses" ON public.courses;
DROP POLICY IF EXISTS "Users can delete their own courses" ON public.courses;

-- Disable RLS
ALTER TABLE public.courses DISABLE ROW LEVEL SECURITY;

-- Remove user_id column and foreign key
ALTER TABLE public.courses DROP COLUMN IF EXISTS user_id;

-- Create policy to allow all operations for anonymous users
CREATE POLICY "Allow all operations for everyone"
  ON public.courses
  FOR ALL
  USING (true)
  WITH CHECK (true);
