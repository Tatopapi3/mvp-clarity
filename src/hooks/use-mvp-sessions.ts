import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { MVPLane, LaneTradeoffs, CommitmentOutput, MVPSlide, AppStep } from '@/types/mvp';
import { toast } from 'sonner';

export interface MVPSession {
  id: string;
  user_id: string;
  title: string;
  idea: string;
  current_step: string;
  lanes: MVPLane[] | null;
  tradeoffs: LaneTradeoffs[] | null;
  selected_lane: MVPLane | null;
  commitment: CommitmentOutput | null;
  slides: MVPSlide[] | null;
  spec: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionState {
  idea: string;
  currentStep: AppStep;
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  selectedLane: MVPLane | null;
  commitment: CommitmentOutput | null;
  slides: MVPSlide[];
  spec: string;
}

export function useMVPSessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<MVPSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch all sessions for the user
  const fetchSessions = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('mvp_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      
      // Type cast the JSONB fields properly using unknown first
      const typedSessions: MVPSession[] = (data || []).map(session => ({
        ...session,
        lanes: session.lanes as unknown as MVPLane[] | null,
        tradeoffs: session.tradeoffs as unknown as LaneTradeoffs[] | null,
        selected_lane: session.selected_lane as unknown as MVPLane | null,
        commitment: session.commitment as unknown as CommitmentOutput | null,
        slides: session.slides as unknown as MVPSlide[] | null,
      }));
      
      setSessions(typedSessions);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Create a new session
  const createSession = useCallback(async (idea: string): Promise<string | null> => {
    if (!user) return null;

    try {
      // Generate title from idea (first 50 chars)
      const title = idea.length > 50 ? idea.slice(0, 47) + '...' : idea;

      const { data, error } = await supabase
        .from('mvp_sessions')
        .insert({
          user_id: user.id,
          title,
          idea,
          current_step: 'idea-input',
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentSessionId(data.id);
      await fetchSessions();
      return data.id;
    } catch (error) {
      console.error('Error creating session:', error);
      toast.error('Failed to create session');
      return null;
    }
  }, [user, fetchSessions]);

  // Update an existing session
  const updateSession = useCallback(async (
    sessionId: string,
    updates: Partial<{
      title: string;
      idea: string;
      current_step: string;
      lanes: MVPLane[];
      tradeoffs: LaneTradeoffs[];
      selected_lane: MVPLane;
      commitment: CommitmentOutput;
      slides: MVPSlide[];
      spec: string;
    }>
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      // Cast updates to be compatible with Supabase's Json type
      const dbUpdates = {
        ...updates,
        lanes: updates.lanes as unknown as undefined,
        tradeoffs: updates.tradeoffs as unknown as undefined,
        selected_lane: updates.selected_lane as unknown as undefined,
        commitment: updates.commitment as unknown as undefined,
        slides: updates.slides as unknown as undefined,
      };
      
      // Only include defined values
      const cleanUpdates = Object.fromEntries(
        Object.entries(dbUpdates).filter(([_, v]) => v !== undefined)
      );

      const { error } = await supabase
        .from('mvp_sessions')
        .update(cleanUpdates)
        .eq('id', sessionId)
        .eq('user_id', user.id);

      if (error) throw error;

      await fetchSessions();
      return true;
    } catch (error) {
      console.error('Error updating session:', error);
      return false;
    }
  }, [user, fetchSessions]);

  // Delete a session
  const deleteSession = useCallback(async (sessionId: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('mvp_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', user.id);

      if (error) throw error;

      if (currentSessionId === sessionId) {
        setCurrentSessionId(null);
      }
      
      await fetchSessions();
      toast.success('Session deleted');
      return true;
    } catch (error) {
      console.error('Error deleting session:', error);
      toast.error('Failed to delete session');
      return false;
    }
  }, [user, currentSessionId, fetchSessions]);

  // Load a session's state
  const loadSession = useCallback((session: MVPSession): SessionState => {
    return {
      idea: session.idea,
      currentStep: session.current_step as AppStep,
      lanes: session.lanes || [],
      tradeoffs: session.tradeoffs || [],
      selectedLane: session.selected_lane || null,
      commitment: session.commitment || null,
      slides: session.slides || [],
      spec: session.spec || '',
    };
  }, []);

  // Get a session by ID
  const getSession = useCallback((sessionId: string): MVPSession | undefined => {
    return sessions.find(s => s.id === sessionId);
  }, [sessions]);

  // Fetch sessions on mount
  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return {
    sessions,
    currentSessionId,
    setCurrentSessionId,
    isLoading,
    fetchSessions,
    createSession,
    updateSession,
    deleteSession,
    loadSession,
    getSession,
  };
}
