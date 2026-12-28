import { afterEach, describe, expect, it, vi } from "vitest";
import { generateCommitment, generateLanes, generateSlides, generateSpec, generateTradeoffs } from "@/lib/api";
import { onAiStatus, type AiStatus } from "@/lib/ai-status";
import { SAMPLES } from "@/data/samples";

const pet = SAMPLES[0];
const custom = { id: "lane-1", targetUser: "Dog walkers", coreProblem: "No routes", primaryAction: "Plan a route" };
const customLanes = [1, 2, 3].map((n) => ({ ...custom, id: `lane-${n}` }));
const ok = (body: unknown) => vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body });
const fail = (status: number) => vi.fn().mockResolvedValue({ ok: false, status, json: async () => ({ error: "x" }) });

function track() {
  const seen: AiStatus[] = [];
  const off = onAiStatus((s) => seen.push(s));
  return { seen, off };
}

describe("AI client in demo mode (no login)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("a built-in example never calls the AI", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await generateLanes(pet.idea)).toEqual(pet.lanes);
    expect(await generateTradeoffs(pet.idea, pet.lanes)).toEqual(pet.tradeoffs);
    const c = await generateCommitment(pet.idea, pet.lanes[0]);
    expect(c).toEqual(pet.commitments["pet-1"]);
    expect(await generateSlides(c)).toHaveLength(6);
    expect(await generateSpec(c)).toContain("# MVP Specification");
    expect(f).not.toHaveBeenCalled();
  });

  it("a typed idea uses the AI answer when the API works", async () => {
    const lanes = customLanes;
    const f = ok({ lanes });
    vi.stubGlobal("fetch", f);
    const { seen, off } = track();
    expect(await generateLanes("An app for dog walkers")).toEqual(lanes);
    off();
    expect(f.mock.calls[0][0]).toBe("/api/generate-mvp");
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ type: "lanes", idea: "An app for dog walkers" });
    expect(seen).toEqual(["ai"]);
  });

  it("falls back to the closest sample when the API says 503 (no key)", async () => {
    vi.stubGlobal("fetch", fail(503));
    const { seen, off } = track();
    const lanes = await generateLanes("An app for my dog walking business");
    off();
    expect(lanes).toEqual(pet.lanes);
    expect(seen).toEqual(["fallback"]);
  });

  it("falls back on rate limits, network errors and unusable answers", async () => {
    for (const f of [fail(429), vi.fn().mockRejectedValue(new Error("offline")), ok({ lanes: [] }), ok({ error: "boom" }), ok(null)]) {
      vi.stubGlobal("fetch", f);
      expect(await generateLanes("a farm vegetable box")).toEqual(SAMPLES[2].lanes);
    }
  });

  it("custom lanes: AI tradeoffs when valid, neutral ratings when not", async () => {
    const r = { level: "high", explanation: "x" };
    const t = customLanes.map((l) => ({ laneId: l.id, userUrgency: r, easeOfValidation: r, scopeDiscipline: r, differentiation: r, founderLeverage: r }));
    vi.stubGlobal("fetch", ok({ tradeoffs: t }));
    expect(await generateTradeoffs("idea", customLanes)).toEqual(t);

    vi.stubGlobal("fetch", fail(503));
    const neutral = await generateTradeoffs("idea", customLanes);
    expect(neutral).toHaveLength(3);
    expect(neutral[0].userUrgency.level).toBe("medium");
  });

  it("custom commitment, slides and spec fall back to built-in builders", async () => {
    vi.stubGlobal("fetch", fail(503));
    const c = await generateCommitment("idea", custom);
    expect(c.oneActionMVP).toBe("Plan a route");
    expect(c.notBuilding).toHaveLength(4);
    expect(await generateSlides(c)).toHaveLength(6);
    expect(await generateSpec(c)).toContain("Plan a route");
  });
});
