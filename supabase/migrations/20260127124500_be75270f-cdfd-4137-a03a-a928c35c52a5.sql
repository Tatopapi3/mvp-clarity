-- Create table for MVP generation sessions
CREATE TABLE public.mvp_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'Untitled Session',
  idea TEXT NOT NULL,
  current_step TEXT NOT NULL DEFAULT 'idea',
  lanes JSONB,
  tradeoffs JSONB,
  selected_lane JSONB,
  commitment JSONB,
  slides JSONB,
  spec TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.mvp_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own sessions" 
ON public.mvp_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions" 
ON public.mvp_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions" 
ON public.mvp_sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions" 
ON public.mvp_sessions 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_mvp_sessions_updated_at
BEFORE UPDATE ON public.mvp_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();