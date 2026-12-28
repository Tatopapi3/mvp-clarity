import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AUTH_ENABLED } from '@/lib/config';
import { selectSessionStore } from '@/lib/session-store';
import type { MVPSession, SessionState, SessionUpdate } from '@/lib/session-store/types';
import type { AppStep } from '@/types/mvp';
import { toast } from 'sonner';

export type { MVPSession, SessionState } from '@/lib/session-store/types';

/** Saved sessions for the current visitor: in this browser (demo) or in Supabase (signed in). */
export function useMVPSessions() {
  const { user } = useAuth();
  const store = useMemo(() => selectSessionStore({ authEnabled: AUTH_ENABLED, userId: user?.id ?? null }), [user?.id]);
  const [sessions, setSessions] = useState<MVPSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSessions = useCallback(async () => {
    if (!store) return;
    setIsLoading(true);
    try {
      setSessions(await store.list());
    } catch (error) {
      console.error('Error fetching sessions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [store]);

  const createSession = useCallback(async (idea: string): Promise<string | null> => {
    if (!store) return null;
    try {
      const created = await store.create(idea);
      setCurrentSessionId(created.id);
      await fetchSessions();
      return created.id;
    } catch (error) {
      console.error('Error creating session:', error);
      toast.error('Failed to create session');
      return null;
    }
  }, [store, fetchSessions]);

  const updateSession = useCallback(async (sessionId: string, updates: SessionUpdate): Promise<boolean> => {
    if (!store) return false;
    try {
      const ok = await store.update(sessionId, updates);
      await fetchSessions();
      return ok;
    } catch (error) {
      console.error('Error updating session:', error);
      return false;
    }
  }, [store, fetchSessions]);

  const deleteSession = useCallback(async (sessionId: string): Promise<boolean> => {
    if (!store) return false;
    try {
      await store.remove(sessionId);
      if (currentSessionId === sessionId) setCurrentSessionId(null);
      await fetchSessions();
      toast.success('Session deleted');
      return true;
    } catch (error) {
      console.error('Error deleting session:', error);
      toast.error('Failed to delete session');
      return false;
    }
  }, [store, currentSessionId, fetchSessions]);

  const clearSessions = useCallback(async (): Promise<boolean> => {
    if (!store) return false;
    try {
      for (const s of await store.list()) await store.remove(s.id);
      setCurrentSessionId(null);
      await fetchSessions();
      toast.success('Saved work cleared');
      return true;
    } catch (error) {
      console.error('Error clearing sessions:', error);
      toast.error('Failed to clear saved work');
      return false;
    }
  }, [store, fetchSessions]);

  const loadSession = useCallback((session: MVPSession): SessionState => ({
    idea: session.idea,
    currentStep: session.current_step as AppStep,
    lanes: session.lanes || [],
    tradeoffs: session.tradeoffs || [],
    selectedLane: session.selected_lane || null,
    commitment: session.commitment || null,
    slides: session.slides || [],
    spec: session.spec || '',
  }), []);

  const getSession = useCallback((sessionId: string): MVPSession | undefined => sessions.find((s) => s.id === sessionId), [sessions]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return { sessions, currentSessionId, setCurrentSessionId, isLoading, fetchSessions, createSession, updateSession, deleteSession, clearSessions, loadSession, getSession };
}
