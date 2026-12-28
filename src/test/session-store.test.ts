import { beforeEach, describe, expect, it } from "vitest";
import { parseAuthFlag } from "@/lib/config";
import { LOCAL_STORAGE_KEY, MAX_LOCAL_SESSIONS, createLocalSessionStore, normalizeSession, readSessions } from "@/lib/session-store/local";
import { selectSessionStore } from "@/lib/session-store";

describe("VITE_AUTH_ENABLED flag", () => {
  it("is off unless it says so", () => {
    for (const v of [undefined, "", "false", "0", "no", "off", "maybe", 1, null]) expect(parseAuthFlag(v), String(v)).toBe(false);
  });
  it("turns on for true / 1 / yes / on in any case", () => {
    for (const v of ["true", "TRUE", " True ", "1", "yes", "on"]) expect(parseAuthFlag(v), v).toBe(true);
  });
});

describe("local session store (demo)", () => {
  beforeEach(() => localStorage.clear());

  it("creates, lists newest first, updates and removes", async () => {
    const store = createLocalSessionStore(localStorage);
    const a = await store.create("first idea");
    await new Promise((r) => setTimeout(r, 5));
    const b = await store.create("second idea");
    expect((await store.list()).map((s) => s.idea)).toEqual(["second idea", "first idea"]);

    await new Promise((r) => setTimeout(r, 5));
    expect(await store.update(a.id, { current_step: "lane-generation", spec: "hello" })).toBe(true);
    const list = await store.list();
    expect(list[0].id).toBe(a.id); // updating moves it to the top
    expect(list[0]).toMatchObject({ current_step: "lane-generation", spec: "hello", user_id: "demo" });

    expect(await store.remove(b.id)).toBe(true);
    expect(await store.remove("nope")).toBe(false);
    expect((await store.list()).map((s) => s.id)).toEqual([a.id]);
    expect(await store.update("nope", { idea: "x" })).toBe(false);
  });

  it("titles long ideas the way the signed-in app does", async () => {
    const s = await createLocalSessionStore(localStorage).create("x".repeat(80));
    expect(s.title).toBe("x".repeat(47) + "...");
  });

  it("keeps the data in a versioned key and survives a reload (a new store reads the same data)", async () => {
    await createLocalSessionStore(localStorage).create("remember me");
    const raw = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) as string);
    expect(raw.version).toBe(1);
    expect((await createLocalSessionStore(localStorage).list())[0].idea).toBe("remember me");
  });

  it("caps the number of saved sessions, dropping the oldest", async () => {
    const store = createLocalSessionStore(localStorage);
    const ids: string[] = [];
    for (let i = 0; i < MAX_LOCAL_SESSIONS + 5; i++) {
      ids.push((await store.create(`idea ${i}`)).id);
      await new Promise((r) => setTimeout(r, 2));
    }
    const list = await store.list();
    expect(list).toHaveLength(MAX_LOCAL_SESSIONS);
    expect(list.some((s) => s.id === ids[0])).toBe(false);
    expect(list[0].id).toBe(ids[ids.length - 1]);
  });

  it("tolerates corrupt or foreign data instead of crashing", () => {
    for (const bad of ["not json", "null", "[]", '{"version":99,"sessions":[]}', '{"version":1,"sessions":"nope"}', '{"version":1}']) {
      localStorage.setItem(LOCAL_STORAGE_KEY, bad);
      expect(readSessions(localStorage), bad).toEqual([]);
    }
  });

  it("drops invalid entries, repairs missing fields and removes duplicates", () => {
    localStorage.setItem(
      LOCAL_STORAGE_KEY,
      JSON.stringify({ version: 1, sessions: [null, 5, { id: 1, idea: "x" }, { id: "a", idea: "ok", lanes: "bad", commitment: [1], slides: [{ title: "t", content: [] }] }, { id: "a", idea: "dup" }] })
    );
    const list = readSessions(localStorage);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: "a", idea: "ok", lanes: null, commitment: null, current_step: "idea-input", title: "ok" });
    expect(list[0].slides).toHaveLength(1);
  });

  it("falls back to memory when there is no storage at all", async () => {
    const store = createLocalSessionStore(undefined);
    await store.create("in memory");
    // with no Storage object the store still works for this visit (jsdom provides localStorage by default,
    // so build the memory-only variant explicitly)
    const mem = createLocalSessionStore({ getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); }, removeItem: () => {} } as unknown as Storage);
    expect(await mem.list()).toEqual([]);
    expect(await mem.update("x", { idea: "y" })).toBe(false);
  });

  it("clear() forgets everything", async () => {
    const store = createLocalSessionStore(localStorage);
    await store.create("a");
    store.clear();
    expect(await store.list()).toEqual([]);
  });

  it("normalizeSession needs an id and an idea", () => {
    expect(normalizeSession({ id: "a" })).toBeNull();
    expect(normalizeSession({ idea: "a" })).toBeNull();
    expect(normalizeSession({ id: "a", idea: "b" })?.title).toBe("b");
  });
});

describe("session store selection", () => {
  it("demo (auth off) always uses this browser, signed in or not", () => {
    expect(selectSessionStore({ authEnabled: false, userId: null })?.kind).toBe("local");
    expect(selectSessionStore({ authEnabled: false, userId: "u1" })?.kind).toBe("local");
  });
  it("auth on: Supabase for a signed-in user, nothing before sign-in", () => {
    expect(selectSessionStore({ authEnabled: true, userId: "u1" })?.kind).toBe("supabase");
    expect(selectSessionStore({ authEnabled: true, userId: null })).toBeNull();
  });
});
