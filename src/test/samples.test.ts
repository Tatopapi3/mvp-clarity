import { describe, expect, it } from "vitest";
import { SAMPLES, findSampleByIdea, findSampleByLanes, nearestSample } from "@/data/samples";
import { CRITERIA, DEFAULT_WEIGHTS, getRecommendedLaneId, rankLanes, scoreLane, type Weights } from "@/lib/scoring";
import { buildSlides, buildSpec, fallbackCommitment, fallbackTradeoffs, sampleLanesFor } from "@/lib/demo-content";
import { buildCommitmentMarkdown } from "@/lib/commitment-export";

describe("sample data", () => {
  it("ships the three requested ideas", () => {
    expect(SAMPLES.map((s) => s.id)).toEqual(["pet-sitting", "habit-tracker", "farm-box"]);
  });

  for (const s of SAMPLES) {
    describe(s.label, () => {
      it("has an idea that fits the idea box and three distinct lanes", () => {
        expect(s.idea.length).toBeGreaterThan(20);
        expect(s.idea.length).toBeLessThanOrEqual(280);
        expect(s.lanes).toHaveLength(3);
        expect(new Set(s.lanes.map((l) => l.id)).size).toBe(3);
        for (const l of s.lanes) for (const f of [l.targetUser, l.coreProblem, l.primaryAction]) expect(f.trim().length).toBeGreaterThan(10);
      });

      it("scores all five criteria on every lane, with a level and a real explanation", () => {
        expect(s.tradeoffs.map((t) => t.laneId)).toEqual(s.lanes.map((l) => l.id));
        for (const t of s.tradeoffs) {
          for (const { key } of CRITERIA) {
            expect(["low", "medium", "high"], `${t.laneId}.${key}`).toContain(t[key].level);
            expect(t[key].explanation.trim().length, `${t.laneId}.${key}`).toBeGreaterThan(15);
          }
        }
      });

      it("has a complete commitment per lane with exactly four things not being built", () => {
        for (const l of s.lanes) {
          const c = s.commitments[l.id];
          expect(c, l.id).toBeDefined();
          expect(c.notBuilding).toHaveLength(4);
          for (const f of [c.targetUser, c.coreProblem, c.oneActionMVP, c.biggestRisk, c.nextStep, ...c.notBuilding]) expect(f.trim().length).toBeGreaterThan(5);
        }
        expect(Object.keys(s.commitments).sort()).toEqual(s.lanes.map((l) => l.id).sort());
      });

      it("has a clear winner at default weights, and weights change the scores", () => {
        const ranked = rankLanes(s.tradeoffs);
        expect(ranked[0].total).toBeGreaterThan(ranked[1].total);
        const heavy: Weights = { ...DEFAULT_WEIGHTS, userUrgency: 5, easeOfValidation: 5 };
        for (const t of s.tradeoffs) expect(scoreLane(t, heavy).total).not.toBe(scoreLane(t, DEFAULT_WEIGHTS).total);
      });
    });
  }

  it("the answer depends on the weights for the pet-sitting and habit samples", () => {
    const heavy: Weights = { ...DEFAULT_WEIGHTS, userUrgency: 5, easeOfValidation: 5 };
    const pet = SAMPLES[0].tradeoffs, habit = SAMPLES[1].tradeoffs;
    expect(getRecommendedLaneId(pet)).toBe("pet-2");
    expect(getRecommendedLaneId(pet, heavy)).toBe("pet-1");
    expect(getRecommendedLaneId(habit)).toBe("habit-1");
    expect(getRecommendedLaneId(habit, heavy)).toBe("habit-2");
  });

  it("finds samples by idea, by lanes and by keywords", () => {
    expect(findSampleByIdea(`  ${SAMPLES[1].idea.toUpperCase()} `)?.id).toBe("habit-tracker");
    expect(findSampleByIdea("something else")).toBeNull();
    expect(findSampleByLanes(SAMPLES[2].lanes)?.id).toBe("farm-box");
    expect(findSampleByLanes([{ id: "lane-1" }])).toBeNull();
    expect(findSampleByLanes([])).toBeNull();
    expect(nearestSample("a dog walking app").id).toBe("pet-sitting");
    expect(nearestSample("fresh vegetable delivery from the farm").id).toBe("farm-box");
    expect(nearestSample("zzz").id).toBe("pet-sitting");
  });
});

describe("fallback builders", () => {
  it("sample lanes get sample tradeoffs and commitments", () => {
    const { sample, lanes } = sampleLanesFor("my study habit app for students");
    expect(sample.id).toBe("habit-tracker");
    expect(fallbackTradeoffs(lanes)).toEqual(sample.tradeoffs);
    expect(fallbackCommitment(lanes[1])).toEqual(sample.commitments[lanes[1].id]);
  });

  it("other lanes get neutral ratings and a commitment built from the lane", () => {
    const lane = { id: "lane-1", targetUser: "Dog walkers", coreProblem: "No route planning", primaryAction: "Plan a route" };
    const t = fallbackTradeoffs([lane]);
    expect(t[0].laneId).toBe("lane-1");
    for (const { key } of CRITERIA) expect(t[0][key].level).toBe("medium");
    const c = fallbackCommitment(lane);
    expect(c).toMatchObject({ targetUser: "Dog walkers", oneActionMVP: "Plan a route" });
    expect(c.notBuilding).toHaveLength(4);
  });

  it("builds six slides with 3-4 bullets and a markdown spec", () => {
    const c = SAMPLES[0].commitments["pet-1"];
    const slides = buildSlides(c);
    expect(slides).toHaveLength(6);
    for (const s of slides) {
      expect(s.title).toBeTruthy();
      expect(s.content.length).toBeGreaterThanOrEqual(3);
      expect(s.content.length).toBeLessThanOrEqual(4);
    }
    const spec = buildSpec(c, SAMPLES[0].idea);
    expect(spec).toContain("# MVP Specification");
    expect(spec).toContain(c.oneActionMVP);
    for (const n of c.notBuilding) expect(spec).toContain(n);
  });

  it("exports the commitment as markdown", () => {
    const c = SAMPLES[2].commitments["csa-2"];
    const md = buildCommitmentMarkdown(c, SAMPLES[2].idea);
    for (const part of [c.oneActionMVP, c.targetUser, c.coreProblem, c.biggestRisk, c.nextStep, ...c.notBuilding.map((n) => `- ${n}`)]) expect(md).toContain(part);
    expect(md.startsWith("# My MVP commitment")).toBe(true);
  });
});
