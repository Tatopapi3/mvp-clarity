import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler, { RATE_MAX, clientIp, overRateLimit, resetRateLimit } from "../../api/generate-mvp";

function run(body: unknown, opts: { method?: string; ip?: string } = {}) {
  const out: { status: number; body: unknown; headers: Record<string, string> } = { status: 200, body: undefined, headers: {} };
  const res = {
    status(c: number) { out.status = c; return res; },
    setHeader(k: string, v: string) { out.headers[k] = v; },
    json(b: unknown) { out.body = b; },
    end() {},
  };
  const req = { method: opts.method ?? "POST", headers: { "x-forwarded-for": opts.ip ?? "1.1.1.1" }, body };
  return handler(req, res).then(() => out);
}

const lanesBody = { type: "lanes", idea: "A marketplace for pet sitters" };
const goodLanes = { lanes: [1, 2, 3].map((n) => ({ id: `lane-${n}`, targetUser: "u", coreProblem: "p", primaryAction: "a" })) };

describe("/api/generate-mvp", () => {
  const original = { ...process.env };
  beforeEach(() => { resetRateLimit(); });
  afterEach(() => { process.env = { ...original }; vi.unstubAllGlobals(); });

  it("only accepts POST", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    const r = await run(lanesBody, { method: "GET" });
    expect(r.status).toBe(405);
  });

  it("answers 503 when no key is configured (the app then uses its samples)", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const r = await run(lanesBody);
    expect(r.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 400 for invalid input without calling the AI", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await run({ type: "lanes", idea: "" })).status).toBe(400);
    expect((await run("not json{")).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("calls Anthropic with the env key and model, and returns the validated tool output", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    process.env.ANTHROPIC_MODEL = "my-model";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: goodLanes }] }) });
    vi.stubGlobal("fetch", fetchMock);
    const r = await run(lanesBody);
    expect(r.status).toBe(200);
    expect(r.body).toEqual(goodLanes);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(init.headers["x-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body).model).toBe("my-model");
  });

  it("defaults the model when none is set", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    delete process.env.ANTHROPIC_MODEL;
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: goodLanes }] }) });
    vi.stubGlobal("fetch", fetchMock);
    await run(lanesBody);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).model).toBe("claude-sonnet-5-5");
  });

  it("maps upstream failures and unusable answers to 429 / 502 without leaking details", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 429, text: async () => "secret details" }));
    expect((await run(lanesBody)).status).toBe(429);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const r = await run(lanesBody);
    expect(r.status).toBe(502);
    expect(JSON.stringify(r.body)).not.toContain("secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: { lanes: [] } }] }) }));
    expect((await run(lanesBody)).status).toBe(502);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    expect((await run(lanesBody)).status).toBe(502);
  });

  it("rate limits per IP with 429", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: goodLanes }] }) }));
    for (let i = 0; i < RATE_MAX; i++) expect((await run(lanesBody, { ip: "9.9.9.9" })).status).toBe(200);
    expect((await run(lanesBody, { ip: "9.9.9.9" })).status).toBe(429);
    expect((await run(lanesBody, { ip: "8.8.8.8" })).status).toBe(200);
  });
});

describe("rate limiter and ip helpers", () => {
  beforeEach(() => resetRateLimit());
  it("forgets hits after the window", () => {
    const t0 = 1_000_000;
    expect(overRateLimit("a", t0, 2)).toBe(false);
    expect(overRateLimit("a", t0 + 1, 2)).toBe(false);
    expect(overRateLimit("a", t0 + 2, 2)).toBe(true);
    expect(overRateLimit("a", t0 + 60 * 60 * 1000 + 10, 2)).toBe(false);
  });
  it("uses the first forwarded address", () => {
    expect(clientIp({ headers: { "x-forwarded-for": "5.5.5.5, 6.6.6.6" } })).toBe("5.5.5.5");
    expect(clientIp({ headers: {}, socket: { remoteAddress: "7.7.7.7" } })).toBe("7.7.7.7");
    expect(clientIp({ headers: {} })).toBe("unknown");
  });
});
