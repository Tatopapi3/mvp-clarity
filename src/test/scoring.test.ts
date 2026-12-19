import { describe, expect, it } from "vitest";
import type { LaneTradeoffs, TradeoffRating } from "@/types/mvp";
import { CRITERIA, DEFAULT_WEIGHTS, WEIGHT_MAX, WEIGHT_MIN, clampWeight, getRecommendedLaneId, normalizeWeights, rankLanes, scoreLane } from "@/lib/scoring";

const r = (level: TradeoffRating["level"]): TradeoffRating => ({ level, explanation: "" });
const lane = (laneId: string, urgency: TradeoffRating["level"], ease: TradeoffRating["level"], scope: TradeoffRating["level"], diff: TradeoffRating["level"], lev: TradeoffRating["level"]): LaneTradeoffs => ({
  laneId, userUrgency: r(urgency), easeOfValidation: r(ease), scopeDiscipline: r(scope), differentiation: r(diff), founderLeverage: r(lev),
});

/** The scoring the app shipped with: a plain sum of 3/2/1 points, first lane wins ties. */
function legacyRecommended(tradeoffs: LaneTradeoffs[]): string {
  const pts = (l: TradeoffRating["level"]) => (l === "high" ? 3 : l === "medium" ? 2 : 1);
  const totals = tradeoffs.map((t) => ({ id: t.laneId, total: pts(t.userUrgency.level) + pts(t.easeOfValidation.level) + pts(t.scopeDiscipline.level) + pts(t.differentiation.level) + pts(t.founderLeverage.level) }));
  return totals.sort((a, b) => b.total - a.total)[0].id;
}

const A = lane("a", "high", "high", "low", "low", "low");     // 3+3+1+1+1 = 9
const B = lane("b", "medium", "medium", "medium", "medium", "medium"); // 10
const C = lane("c", "low", "low", "high", "high", "high");    // 1+1+3+3+3 = 11

describe("weights", () => {
  it("clamps to whole numbers between 1 and 5 and rejects garbage", () => {
    expect(clampWeight(0)).toBe(WEIGHT_MIN);
    expect(clampWeight(-4)).toBe(WEIGHT_MIN);
    expect(clampWeight(9)).toBe(WEIGHT_MAX);
    expect(clampWeight(2.6)).toBe(3);
    expect(clampWeight("4")).toBe(4);
    for (const bad of [NaN, Infinity, "abc", null, undefined, {}]) expect(clampWeight(bad)).toBe(3);
  });

  it("normalizes partial or corrupt saved data to a complete set of valid weights", () => {
    expect(normalizeWeights(undefined)).toEqual(DEFAULT_WEIGHTS);
    expect(normalizeWeights("nope")).toEqual(DEFAULT_WEIGHTS);
    expect(normalizeWeights({ userUrgency: 5, founderLeverage: 0, extra: 9 })).toEqual({ ...DEFAULT_WEIGHTS, userUrgency: 5, founderLeverage: 1 });
    expect(Object.keys(normalizeWeights({})).sort()).toEqual(CRITERIA.map((c) => c.key).sort());
  });
});

describe("scoring", () => {
  it("equal weights reproduce the old plain sum (any weight, as long as they are equal)", () => {
    const lanes = [A, B, C];
    expect(getRecommendedLaneId(lanes)).toBe(legacyRecommended(lanes));
    for (const w of [1, 2, 3, 4, 5]) {
      const equal = normalizeWeights(Object.fromEntries(CRITERIA.map((c) => [c.key, w])));
      expect(getRecommendedLaneId(lanes, equal)).toBe("c");
      expect(scoreLane(B, equal).total).toBe(10 * w);
    }
    expect(scoreLane(B).total).toBe(30);
    expect(scoreLane(B).max).toBe(45);
  });

  it("weights can change the winner", () => {
    const urgencyAndEase = normalizeWeights({ userUrgency: 5, easeOfValidation: 5, scopeDiscipline: 1, differentiation: 1, founderLeverage: 1 });
    expect(getRecommendedLaneId([A, B, C], urgencyAndEase)).toBe("a");
    const leverage = normalizeWeights({ founderLeverage: 5, differentiation: 5, userUrgency: 1, easeOfValidation: 1, scopeDiscipline: 1 });
    expect(getRecommendedLaneId([A, B, C], leverage)).toBe("c");
  });

  it("zero and negative weights are clamped to 1, so a criterion can never be ignored or flip a ranking", () => {
    const zeros = { userUrgency: 0, easeOfValidation: -3, scopeDiscipline: 0, differentiation: 0, founderLeverage: 0 };
    expect(scoreLane(A, zeros as never).total).toBe(9);
    expect(getRecommendedLaneId([A, B, C], zeros as never)).toBe("c");
  });

  it("ties keep the original lane order, and the ranking is sorted best first", () => {
    const x = lane("x", "high", "low", "low", "low", "low"); // 7
    const y = lane("y", "low", "high", "low", "low", "low"); // 7
    expect(rankLanes([x, y]).map((s) => s.laneId)).toEqual(["x", "y"]);
    expect(rankLanes([y, x]).map((s) => s.laneId)).toEqual(["y", "x"]);
    expect(rankLanes([A, B, C]).map((s) => s.laneId)).toEqual(["c", "b", "a"]);
  });

  it("reports a percent of the best possible score", () => {
    const allHigh = lane("h", "high", "high", "high", "high", "high");
    const allLow = lane("l", "low", "low", "low", "low", "low");
    expect(scoreLane(allHigh).percent).toBe(100);
    expect(scoreLane(allLow).percent).toBe(33);
  });

  it("handles no lanes without crashing", () => {
    expect(getRecommendedLaneId([])).toBe("");
    expect(rankLanes([])).toEqual([]);
  });

  it("tolerates a missing rating from an old or hand-edited session", () => {
    const broken = { laneId: "z", userUrgency: r("high") } as unknown as LaneTradeoffs;
    expect(() => scoreLane(broken)).not.toThrow();
  });
});


describe("criterionBreakdown and laneHighlights", () => {
  const r = (level: "low" | "medium" | "high") => ({ level, explanation: "" });
  const t = { laneId: "a", userUrgency: r("high"), easeOfValidation: r("medium"), scopeDiscipline: r("low"), differentiation: r("high"), founderLeverage: r("low") };

  it("breaks the total into per-criterion points that add up to the lane score", async () => {
    const { criterionBreakdown, scoreLane, DEFAULT_WEIGHTS } = await import("@/lib/scoring");
    const weights = { ...DEFAULT_WEIGHTS, userUrgency: 5, founderLeverage: 1 };
    const parts = criterionBreakdown(t, weights);
    expect(parts.map((p) => p.key)).toEqual(["userUrgency", "easeOfValidation", "scopeDiscipline", "differentiation", "founderLeverage"]);
    expect(parts.reduce((n, p) => n + p.points, 0)).toBe(scoreLane(t, weights).total);
    expect(parts.reduce((n, p) => n + p.max, 0)).toBe(scoreLane(t, weights).max);
    expect(parts[0]).toEqual({ key: "userUrgency", points: 15, max: 15 });
  });

  it("lists the strongest and weakest criteria, most important first", async () => {
    const { laneHighlights, DEFAULT_WEIGHTS } = await import("@/lib/scoring");
    expect(laneHighlights(t)).toEqual({ strengths: ["userUrgency", "differentiation"], risks: ["scopeDiscipline", "founderLeverage"] });
    const h = laneHighlights(t, { ...DEFAULT_WEIGHTS, differentiation: 5, founderLeverage: 5 });
    expect(h.strengths).toEqual(["differentiation", "userUrgency"]);
    expect(h.risks).toEqual(["founderLeverage", "scopeDiscipline"]);
  });

  it("returns nothing when nothing is rated that way", async () => {
    const { laneHighlights } = await import("@/lib/scoring");
    const flat = { ...t, userUrgency: r("medium"), differentiation: r("medium"), scopeDiscipline: r("medium"), founderLeverage: r("medium") };
    expect(laneHighlights(flat)).toEqual({ strengths: [], risks: [] });
  });
});
