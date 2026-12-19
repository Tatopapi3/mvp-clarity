// Allow-list for the password-reset redirect. Pure TypeScript with no imports, so Deno (edge function) and
// vitest (src/test/redirect.test.ts) run the same code.
//
// Why strict: the reset email contains a link that sends the user to `${origin}/reset-password`. If an attacker
// could choose that origin, the recovery token would be delivered to their site (an open redirect).

/** Origins that were always allowed. Deployments add their own via ALLOWED_REDIRECT_ORIGINS. */
export const DEFAULT_ALLOWED_ORIGINS = [
  "https://8d101357-b908-43f6-8114-eba3227f1271.lovableproject.com",
  "https://id-preview--8d101357-b908-43f6-8114-eba3227f1271.lovable.app",
];

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** http is only acceptable for local development; everything else must be https. */
export function isLocalOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    return (u.protocol === "http:" || u.protocol === "https:") && LOCAL_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

// Real DNS names only: letters, digits and hyphens in dot-separated labels, a non-numeric last label (so no raw IPs and
 // no wildcards such as *.example.com, which the URL parser would otherwise accept).
const DNS_NAME = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * Returns the canonical origin if `value` is EXACTLY an origin (scheme + host [+ port]) and nothing else:
 * no path, query, fragment or credentials, https unless local, and already in canonical (lowercase) form.
 * Anything else returns null.
 */
export function strictOrigin(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > 255) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.origin === "null" || url.origin !== value) return null; // path, userinfo, uppercase host, trailing slash...
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLocalOrigin(value))) return null;
  if (!LOCAL_HOSTS.has(url.hostname) && !DNS_NAME.test(url.hostname)) return null;
  return url.origin;
}

/**
 * Parses ALLOWED_REDIRECT_ORIGINS (comma separated). Each entry may have surrounding spaces, a trailing slash
 * and any letter case; entries that are not plain origins are dropped. Defaults are always kept, after the
 * configured ones, so the first configured origin is the fallback.
 */
export function parseAllowedOrigins(env: string | undefined | null, defaults: string[] = DEFAULT_ALLOWED_ORIGINS): string[] {
  const configured: string[] = [];
  for (const raw of (env ?? "").split(",")) {
    const entry = raw.trim().replace(/\/+$/, "");
    if (!entry) continue;
    let canonical: string;
    try {
      canonical = new URL(entry).origin;
    } catch {
      continue;
    }
    // reject anything that carried more than an origin (a path, query, userinfo...)
    if (canonical.toLowerCase() !== entry.toLowerCase()) continue;
    const ok = strictOrigin(canonical);
    if (ok) configured.push(ok);
  }
  return Array.from(new Set([...configured, ...defaults]));
}

/**
 * Picks the origin the reset link may point at: the request's own Origin if it is exactly an allowed origin
 * (or a local dev origin), otherwise the first allowed origin.
 */
export function resolveRedirectOrigin(requestOrigin: string | null | undefined, allowed: string[]): string {
  const candidate = strictOrigin(requestOrigin);
  if (candidate && (allowed.includes(candidate) || isLocalOrigin(candidate))) return candidate;
  return allowed[0];
}

export const resetRedirectUrl = (origin: string) => `${origin}/reset-password`;
