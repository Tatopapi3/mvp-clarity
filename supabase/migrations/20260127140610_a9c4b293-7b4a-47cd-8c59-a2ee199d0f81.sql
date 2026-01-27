-- Add foreign key constraint to mvp_sessions.user_id for referential integrity
-- This ensures orphaned records are cleaned up when users are deleted (GDPR compliance)
ALTER TABLE public.mvp_sessions
ADD CONSTRAINT mvp_sessions_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;