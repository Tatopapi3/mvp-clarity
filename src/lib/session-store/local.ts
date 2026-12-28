import { titleFromIdea, type MVPSession, type SessionStore, type SessionUpdate } from "./types";

export const LOCAL_STORAGE_KEY = "mvp-clarity:sessions:v1";
export const LOCAL_VERSION = 1;
/** Oldest sessions are dropped past this, so a demo can never fill the browser's storage. */
export const MAX_LOCAL_SESSIONS = 20;
export const DEMO_USER_ID = "demo";

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const arrayOrNull = <T,>(v: unknown): T[] | null => (Array.isArray(v) ? (v as T[]) : null);
const objectOrNull = <T,>(v: unknown): T | null => (isObject(v) ? (v as unknown as T) : null);

/** Turns anything found in storage into a valid session, or null if it is not one. */
export function normalizeSession(raw: unknown): MVPSession | null {
  if (!isObject(raw)) return null;
  const { id, idea } = raw;
  if (typeof id !== "string" || !id || typeof idea !== "string") return null;
  const now = new Date().toISOString();
  const created = typeof raw.created_at === "string" && !Number.isNaN(Date.parse(raw.created_at)) ? raw.created_at : now;
  const updated = typeof raw.updated_at === "string" && !Number.isNaN(Date.parse(raw.updated_at)) ? raw.updated_at : created;
  return {
    id,
    user_id: DEMO_USER_ID,
    title: typeof raw.title === "string" && raw.title ? raw.title : titleFromIdea(idea),
    idea,
    current_step: typeof raw.current_step === "string" ? raw.current_step : "idea-input",
    lanes: arrayOrNull<NonNullable<MVPSession["lanes"]>[number]>(raw.lanes),
    tradeoffs: arrayOrNull<NonNullable<MVPSession["tradeoffs"]>[number]>(raw.tradeoffs),
    selected_lane: objectOrNull<NonNullable<MVPSession["selected_lane"]>>(raw.selected_lane),
    commitment: objectOrNull<NonNullable<MVPSession["commitment"]>>(raw.commitment),
    slides: arrayOrNull<NonNullable<MVPSession["slides"]>[number]>(raw.slides),
    spec: typeof raw.spec === "string" ? raw.spec : null,
    created_at: created,
    updated_at: updated,
  };
}

/** Reads the saved sessions. Corrupt data, an old format or an unavailable storage all give an empty list. */
export function readSessions(storage: Pick<Storage, "getItem">): MVPSession[] {
  try {
    const raw = storage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed) || parsed.version !== LOCAL_VERSION || !Array.isArray(parsed.sessions)) return [];
    const seen = new Set<string>();
    const out: MVPSession[] = [];
    for (const item of parsed.sessions) {
      const s = normalizeSession(item);
      if (s && !seen.has(s.id)) { seen.add(s.id); out.push(s); }
    }
    return sortNewestFirst(out);
  } catch {
    return [];
  }
}

const sortNewestFirst = (list: MVPSession[]) => [...list].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));

function writeSessions(storage: Pick<Storage, "setItem">, sessions: MVPSession[]): boolean {
  try {
    const kept = sortNewestFirst(sessions).slice(0, MAX_LOCAL_SESSIONS);
    storage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ version: LOCAL_VERSION, sessions: kept }));
    return true;
  } catch {
    return false; // private mode or storage full: the app keeps working, it just cannot remember
  }
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export interface LocalSessionStore extends SessionStore {
  kind: "local";
  /** Forget everything saved in this browser. */
  clear(): void;
}

export function createLocalSessionStore(storage: Storage | undefined = typeof localStorage === "undefined" ? undefined : localStorage): LocalSessionStore {
  // Without any storage (very locked-down browsers) the demo still works for the current visit.
  const memory: { value: string | null } = { value: null };
  const fallback: Pick<Storage, "getItem" | "setItem" | "removeItem"> = {
    getItem: () => memory.value,
    setItem: (_k, v) => { memory.value = v; },
    removeItem: () => { memory.value = null; },
  };
  const target = storage ?? fallback;

  return {
    kind: "local",
    async list() {
      return readSessions(target);
    },
    async create(idea) {
      const now = new Date().toISOString();
      const session: MVPSession = {
        id: newId(), user_id: DEMO_USER_ID, title: titleFromIdea(idea), idea, current_step: "idea-input",
        lanes: null, tradeoffs: null, selected_lane: null, commitment: null, slides: null, spec: null, created_at: now, updated_at: now,
      };
      writeSessions(target, [session, ...readSessions(target)]);
      return session;
    },
    async update(id, updates: SessionUpdate) {
      const all = readSessions(target);
      const i = all.findIndex((s) => s.id === id);
      if (i < 0) return false;
      const defined = Object.fromEntries(Object.entries(updates).filter(([, v]) => v !== undefined));
      all[i] = { ...all[i], ...defined, updated_at: new Date().toISOString() } as MVPSession;
      return writeSessions(target, all);
    },
    async remove(id) {
      const all = readSessions(target);
      if (!all.some((s) => s.id === id)) return false;
      return writeSessions(target, all.filter((s) => s.id !== id));
    },
    clear() {
      try { target.removeItem(LOCAL_STORAGE_KEY); } catch { /* ignore */ }
    },
  };
}
