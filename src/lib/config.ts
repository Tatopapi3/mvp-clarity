/**
 * Build-time switch for sign-in.
 *
 * Off (the default): the app is a no-login DEMO. Work is saved in this browser and AI answers come from the
 * `/api/generate-mvp` serverless function, with built-in sample analyses as the fallback.
 * On (`VITE_AUTH_ENABLED=true`): the original behaviour comes back: Supabase sign-in, sessions stored per user,
 * and AI through the `generate-mvp` edge function.
 */
export function parseAuthFlag(value: unknown): boolean {
  return typeof value === "string" && ["true", "1", "yes", "on"].includes(value.trim().toLowerCase());
}

export const AUTH_ENABLED = parseAuthFlag(import.meta.env.VITE_AUTH_ENABLED);
export const DEMO_MODE = !AUTH_ENABLED;
