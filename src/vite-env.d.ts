/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "true" brings back sign-in (Supabase). Anything else, or unset, is the no-login demo. */
  readonly VITE_AUTH_ENABLED?: string;
}
