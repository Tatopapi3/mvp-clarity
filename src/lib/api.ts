import { supabase } from "@/integrations/supabase/client";
import { MVPLane, LaneTradeoffs, CommitmentOutput, MVPSlide } from "@/types/mvp";
import { AUTH_ENABLED } from "@/lib/config";
import { reportAiStatus } from "@/lib/ai-status";
import { SAMPLES, findSampleByIdea, findSampleByLanes } from "@/data/samples";
import { buildSlides, buildSpec, fallbackCommitment, fallbackTradeoffs, sampleLanesFor } from "@/lib/demo-content";

/**
 * AI calls.
 * - Auth on: the Supabase edge function `generate-mvp` (signed-in users), exactly as before.
 * - Demo (auth off): the Vercel function /api/generate-mvp. If it is missing a key, rate limited, slow or returns
 *   something unusable, the built-in sample results are used instead so the flow never dead-ends.
 */

const DEMO_ENDPOINT = "/api/generate-mvp";
const DEMO_TIMEOUT_MS = 35_000;

async function viaSupabase<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("generate-mvp", { body });
  if (error) throw new Error(error.message);
  if (data.error) throw new Error(data.error);
  return data as T;
}

/** POSTs to the demo endpoint. Throws on any non-200, network error, timeout or bad JSON. */
async function viaDemoEndpoint<T>(body: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEMO_TIMEOUT_MS);
  try {
    const res = await fetch(DEMO_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`AI unavailable (${res.status})`);
    const data = await res.json();
    if (!data || typeof data !== "object" || data.error) throw new Error("AI unavailable");
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

const isStr = (v: unknown) => typeof v === "string" && v.trim().length > 0;
const isLevel = (v: unknown) => v === "low" || v === "medium" || v === "high";
const lanesOk = (d: { lanes?: MVPLane[] }) =>
  Array.isArray(d.lanes) && d.lanes.length >= 1 && d.lanes.length <= 5 && d.lanes.every((l) => isStr(l?.id) && isStr(l.targetUser) && isStr(l.coreProblem) && isStr(l.primaryAction));
const tradeoffsOk = (d: { tradeoffs?: LaneTradeoffs[] }, lanes: MVPLane[]) =>
  Array.isArray(d.tradeoffs) &&
  lanes.every((l) => d.tradeoffs!.some((t) => t?.laneId === l.id)) &&
  d.tradeoffs.every((t) => ["userUrgency", "easeOfValidation", "scopeDiscipline", "differentiation", "founderLeverage"].every((k) => isLevel((t as unknown as Record<string, { level?: unknown }>)[k]?.level)));
const commitmentOk = (c: CommitmentOutput) => c && [c.targetUser, c.coreProblem, c.oneActionMVP, c.biggestRisk, c.nextStep].every(isStr) && Array.isArray(c.notBuilding) && c.notBuilding.length > 0 && c.notBuilding.every(isStr);
const slidesOk = (d: { slides?: MVPSlide[] }) => Array.isArray(d.slides) && d.slides.length > 0 && d.slides.every((s) => isStr(s?.title) && Array.isArray(s.content) && s.content.length > 0);

/** Runs `ai`; on any failure or bad shape, reports a fallback and returns `fallback()`. */
async function aiOrFallback<T>(ai: () => Promise<T | null>, fallback: () => T): Promise<T> {
  try {
    const result = await ai();
    if (result) {
      reportAiStatus("ai");
      return result;
    }
  } catch {
    /* fall through to the built-in sample */
  }
  reportAiStatus("fallback");
  return fallback();
}

const isSampleCommitment = (c: CommitmentOutput) =>
  SAMPLES.some((s) => Object.values(s.commitments).some((sc) => sc.oneActionMVP === c.oneActionMVP && sc.targetUser === c.targetUser));

export async function generateLanes(idea: string): Promise<MVPLane[]> {
  if (AUTH_ENABLED) return (await viaSupabase<{ lanes: MVPLane[] }>({ type: "lanes", idea })).lanes;

  // Picking one of the built-in examples never needs the AI.
  const exact = findSampleByIdea(idea);
  if (exact) return exact.lanes.map((l) => ({ ...l }));

  return aiOrFallback(
    async () => {
      const data = await viaDemoEndpoint<{ lanes: MVPLane[] }>({ type: "lanes", idea });
      return lanesOk(data) ? data.lanes : null;
    },
    () => sampleLanesFor(idea).lanes
  );
}

export async function generateTradeoffs(idea: string, lanes: MVPLane[]): Promise<LaneTradeoffs[]> {
  if (AUTH_ENABLED) return (await viaSupabase<{ tradeoffs: LaneTradeoffs[] }>({ type: "tradeoffs", idea, lanes })).tradeoffs;

  const sample = findSampleByLanes(lanes);
  if (sample) return fallbackTradeoffs(lanes);

  return aiOrFallback(
    async () => {
      const data = await viaDemoEndpoint<{ tradeoffs: LaneTradeoffs[] }>({ type: "tradeoffs", idea, lanes });
      return tradeoffsOk(data, lanes) ? data.tradeoffs : null;
    },
    () => fallbackTradeoffs(lanes)
  );
}

export async function generateCommitment(idea: string, selectedLane: MVPLane): Promise<CommitmentOutput> {
  if (AUTH_ENABLED) return viaSupabase<CommitmentOutput>({ type: "commitment", idea, selectedLane });

  if (findSampleByLanes([selectedLane])) return fallbackCommitment(selectedLane);

  return aiOrFallback(
    async () => {
      const data = await viaDemoEndpoint<CommitmentOutput>({ type: "commitment", idea, selectedLane });
      return commitmentOk(data) ? data : null;
    },
    () => fallbackCommitment(selectedLane)
  );
}

export async function generateSlides(commitment: CommitmentOutput): Promise<MVPSlide[]> {
  if (AUTH_ENABLED) return (await viaSupabase<{ slides: MVPSlide[] }>({ type: "slides", commitment })).slides;

  if (isSampleCommitment(commitment)) return buildSlides(commitment);

  return aiOrFallback(
    async () => {
      const data = await viaDemoEndpoint<{ slides: MVPSlide[] }>({ type: "slides", commitment });
      return slidesOk(data) ? data.slides : null;
    },
    () => buildSlides(commitment)
  );
}

export async function generateSpec(commitment: CommitmentOutput): Promise<string> {
  if (AUTH_ENABLED) return (await viaSupabase<{ spec: string }>({ type: "spec", commitment })).spec;

  if (isSampleCommitment(commitment)) return buildSpec(commitment);

  return aiOrFallback(
    async () => {
      const data = await viaDemoEndpoint<{ spec: string }>({ type: "spec", commitment });
      return isStr(data.spec) ? data.spec : null;
    },
    () => buildSpec(commitment)
  );
}

// Scoring lives in a pure module (weights per criterion); re-exported here for existing imports.
export { getRecommendedLaneId } from "./scoring";
