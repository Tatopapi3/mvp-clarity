// Vercel serverless function (Node runtime). Calls Anthropic when ANTHROPIC_API_KEY is set in the environment.
// Without a key, or when the visitor is over the limit, it answers 503 / 429 and the app falls back to its built-in
// sample results, so the demo works with zero AI. The key is only ever read from the environment.
import { ValidationError, buildModelRequest, validateModelOutput } from "./_validate.js";

interface Req {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}
interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
  end(): void;
}

// Best-effort, per-IP limit kept in memory. Serverless instances are short-lived and not shared, so this blunts a
// runaway loop on one instance; it is not a hard cap. Use a shared store (e.g. Vercel KV) if you need a real quota.
export const RATE_WINDOW_MS = 60 * 60 * 1000;
export const RATE_MAX = 30;
const hits = new Map<string, number[]>();

export function overRateLimit(key: string, now = Date.now(), max = RATE_MAX): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
  return false;
}
export function resetRateLimit() {
  hits.clear();
}

export function clientIp(req: Req): string {
  const fwd = req.headers["x-forwarded-for"];
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(",")[0]?.trim();
  return first || (req.headers["x-real-ip"] as string | undefined) || req.socket?.remoteAddress || "unknown";
}

const DEFAULT_MODEL = "claude-sonnet-5-5";

export default async function handler(req: Req, res: Res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "AI is not configured on this deployment" });

  let request;
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    request = buildModelRequest(body);
  } catch (e) {
    return res.status(400).json({ error: e instanceof ValidationError ? e.message : "Invalid JSON body" });
  }

  if (overRateLimit(clientIp(req))) return res.status(429).json({ error: "Too many requests. Please try again later." });

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
        max_tokens: 4096,
        system: `${request.system}\n\nRespond only by calling the ${request.tool.name} tool.`,
        messages: [{ role: "user", content: request.user }],
        tools: [request.tool],
        // This model rejects a forced tool_choice, so use auto with a single tool plus the instruction above.
        tool_choice: { type: "auto" },
      }),
    });
    if (!upstream.ok) {
      console.error("Anthropic error status:", upstream.status);
      return res.status(upstream.status === 429 || upstream.status === 529 ? 429 : 502).json({ error: "AI service unavailable" });
    }
    const data = (await upstream.json()) as { content?: { type: string; input?: unknown }[] };
    const block = data.content?.find((b) => b.type === "tool_use");
    const result = validateModelOutput(request.type, block?.input);
    if (!result) return res.status(502).json({ error: "The AI returned an unusable answer" });
    return res.status(200).json(result);
  } catch (e) {
    console.error("generate-mvp failed:", e instanceof Error ? e.message : "unknown");
    return res.status(502).json({ error: "AI service unavailable" });
  }
}
