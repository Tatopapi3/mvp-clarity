import { AUTH_ENABLED } from "@/lib/config";
import { createLocalSessionStore, type LocalSessionStore } from "./local";
import { createSupabaseSessionStore } from "./supabase";
import type { SessionStore } from "./types";

export type { MVPSession, SessionState, SessionStore, SessionUpdate } from "./types";

/**
 * Picks where sessions are saved. Demo (auth off): this browser. Auth on: Supabase for the signed-in user,
 * or nothing until someone is signed in.
 */
export function selectSessionStore(opts: { authEnabled: boolean; userId: string | null }, local?: LocalSessionStore): SessionStore | null {
  if (!opts.authEnabled) return local ?? createLocalSessionStore();
  if (!opts.userId) return null;
  return createSupabaseSessionStore(opts.userId);
}

export const authEnabled = AUTH_ENABLED;
