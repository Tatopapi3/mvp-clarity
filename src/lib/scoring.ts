import type { LaneTradeoffs, TradeoffRating } from "@/types/mvp";

export type CriterionKey = "userUrgency" | "easeOfValidation" | "scopeDiscipline" | "differentiation" | "founderLeverage";

export const CRITERIA: { key: CriterionKey; label: string; description: string }[] = [
  { key: "userUrgency", label: "User Urgency", description: "How immediate is the pain?" },
  { key: "easeOfValidation", label: "Ease of Validation", description: "How quickly can you test it?" },
  { key: "scopeDiscipline", label: "Scope Discipline", description: "How easy to keep focused?" },
  { key: "differentiation", label: "Differentiation", description: "How unique is this approach?" },
  { key: "founderLeverage", label: "Founder Leverage", description: "Can you build this yourself?" },
];

export type Weights = Record<CriterionKey, number>;

export const WEIGHT_MIN = 1;
export const WEIGHT_MAX = 5;
/** 3 for every criterion reproduces the original behaviour: a plain sum of the five ratings. */
export const WEIGHT_DEFAULT = 3;

export const DEFAULT_WEIGHTS: Weights = {
  userUrgency: WEIGHT_DEFAULT,
  easeOfValidation: WEIGHT_DEFAULT,
  scopeDiscipline: WEIGHT_DEFAULT,
  differentiation: WEIGHT_DEFAULT,
  founderLeverage: WEIGHT_DEFAULT,
};

export const LEVEL_POINTS: Record<TradeoffRating["level"], number> = { low: 1, medium: 2, high: 3 };

/** One weight, forced to a whole number between 1 and 5. Missing or invalid values become the default. */
export function clampWeight(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return WEIGHT_DEFAULT;
  return Math.min(WEIGHT_MAX, Math.max(WEIGHT_MIN, Math.round(n)));
}

/** Turns anything (saved JSON, partial objects, garbage) into a complete, valid set of weights. */
export function normalizeWeights(input: unknown): Weights {
  const src = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const out = { ...DEFAULT_WEIGHTS };
  for (const { key } of CRITERIA) if (key in src) out[key] = clampWeight(src[key]);
  return out;
}

export interface LaneScore {
  laneId: string;
  /** Sum of (rating points x weight). */
  total: number;
  /** The best possible total for these weights. */
  max: number;
  /** 0-100 */
  percent: number;
}

export function scoreLane(t: LaneTradeoffs, weights: Weights = DEFAULT_WEIGHTS): LaneScore {
  const w = normalizeWeights(weights);
  let total = 0;
  let max = 0;
  for (const { key } of CRITERIA) {
    total += (LEVEL_POINTS[t[key]?.level] ?? LEVEL_POINTS.low) * w[key];
    max += LEVEL_POINTS.high * w[key];
  }
  return { laneId: t.laneId, total, max, percent: max ? Math.round((total / max) * 100) : 0 };
}

/** Highest score first. Ties keep the original lane order (so default weights match the old behaviour). */
export function rankLanes(tradeoffs: LaneTradeoffs[], weights: Weights = DEFAULT_WEIGHTS): LaneScore[] {
  return tradeoffs.map((t, i) => ({ s: scoreLane(t, weights), i })).sort((a, b) => b.s.total - a.s.total || a.i - b.i).map((x) => x.s);
}

export function getRecommendedLaneId(tradeoffs: LaneTradeoffs[], weights: Weights = DEFAULT_WEIGHTS): string {
  return rankLanes(tradeoffs, weights)[0]?.laneId ?? "";
}
