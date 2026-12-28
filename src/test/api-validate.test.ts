import { describe, expect, it } from "vitest";
import { MAX_IDEA_LENGTH, MAX_STRING_LENGTH, ValidationError, buildModelRequest, cleanString, validateModelOutput } from "../../api/_validate";

const lane = { id: "lane-1", targetUser: "Busy pet owners", coreProblem: "No trusted sitter", primaryAction: "Request a sitter" };
const commitment = { targetUser: "u", coreProblem: "p", oneActionMVP: "a", notBuilding: ["1", "2", "3", "4"], biggestRisk: "r", nextStep: "n" };
const rating = { level: "high", explanation: "because" };
const tradeoff = (laneId: string) => ({ laneId, userUrgency: rating, easeOfValidation: rating, scopeDiscipline: rating, differentiation: rating, founderLeverage: rating });

describe("input validation", () => {
  it("trims and clamps strings, strips control characters, rejects empties and non-strings", () => {
    expect(cleanString("  hi\u0000 there  ", 50)).toBe("hi there");
    expect(cleanString("x".repeat(600), MAX_STRING_LENGTH)).toHaveLength(MAX_STRING_LENGTH);
    expect(() => cleanString("   ", 10)).toThrow(ValidationError);
    expect(() => cleanString(42, 10)).toThrow(ValidationError);
    expect(() => cleanString(undefined, 10)).toThrow(ValidationError);
  });

  it("rejects non-objects and unknown types", () => {
    for (const bad of [null, "x", 5, [], {}, { type: "nope" }, { type: 7 }]) expect(() => buildModelRequest(bad), JSON.stringify(bad)).toThrow(ValidationError);
  });

  it("lanes: needs a non-empty idea and clamps it to the maximum length", () => {
    expect(() => buildModelRequest({ type: "lanes" })).toThrow(ValidationError);
    expect(() => buildModelRequest({ type: "lanes", idea: "   " })).toThrow(ValidationError);
    expect(() => buildModelRequest({ type: "lanes", idea: { a: 1 } })).toThrow(ValidationError);
    const r = buildModelRequest({ type: "lanes", idea: "a".repeat(MAX_IDEA_LENGTH + 500) });
    expect(r.tool.name).toBe("generate_lanes");
    expect(r.user).not.toContain("a".repeat(MAX_IDEA_LENGTH + 1));
    expect(r.user).toContain("a".repeat(MAX_IDEA_LENGTH));
  });

  it("tradeoffs: 1 to 5 valid lanes", () => {
    expect(() => buildModelRequest({ type: "tradeoffs", idea: "i", lanes: [] })).toThrow(ValidationError);
    expect(() => buildModelRequest({ type: "tradeoffs", idea: "i", lanes: Array(6).fill(lane) })).toThrow(ValidationError);
    expect(() => buildModelRequest({ type: "tradeoffs", idea: "i", lanes: "x" })).toThrow(ValidationError);
    expect(() => buildModelRequest({ type: "tradeoffs", idea: "i", lanes: [{ ...lane, targetUser: "" }] })).toThrow(ValidationError);
    const r = buildModelRequest({ type: "tradeoffs", idea: "i", lanes: [lane, { ...lane, id: "lane-2" }, { ...lane, id: "lane-3" }] });
    expect(r.tool.name).toBe("evaluate_tradeoffs");
    expect(r.user).toContain("lane-3");
  });

  it("commitment: needs idea and a valid selectedLane", () => {
    expect(() => buildModelRequest({ type: "commitment", idea: "i" })).toThrow(ValidationError);
    expect(buildModelRequest({ type: "commitment", idea: "i", selectedLane: lane }).tool.name).toBe("generate_commitment");
  });

  it("slides and spec: need a well-formed commitment", () => {
    for (const type of ["slides", "spec"]) {
      expect(() => buildModelRequest({ type })).toThrow(ValidationError);
      expect(() => buildModelRequest({ type, commitment: { ...commitment, notBuilding: "no" } })).toThrow(ValidationError);
      expect(() => buildModelRequest({ type, commitment: { ...commitment, notBuilding: Array(20).fill("x") } })).toThrow(ValidationError);
      expect(() => buildModelRequest({ type, commitment: { ...commitment, nextStep: 3 } })).toThrow(ValidationError);
    }
    expect(buildModelRequest({ type: "slides", commitment }).tool.name).toBe("generate_slides");
    expect(buildModelRequest({ type: "spec", commitment }).tool.name).toBe("generate_spec");
  });

  it("every tool has an object input schema", () => {
    const reqs = [
      buildModelRequest({ type: "lanes", idea: "i" }),
      buildModelRequest({ type: "tradeoffs", idea: "i", lanes: [lane] }),
      buildModelRequest({ type: "commitment", idea: "i", selectedLane: lane }),
      buildModelRequest({ type: "slides", commitment }),
      buildModelRequest({ type: "spec", commitment }),
    ];
    for (const r of reqs) expect(r.tool.input_schema.type).toBe("object");
  });
});

describe("model output validation", () => {
  it("accepts well-formed output for each type", () => {
    expect(validateModelOutput("lanes", { lanes: [lane] })).toEqual({ lanes: [lane] });
    expect(validateModelOutput("tradeoffs", { tradeoffs: [tradeoff("lane-1")] })).toEqual({ tradeoffs: [tradeoff("lane-1")] });
    expect(validateModelOutput("commitment", commitment)).toEqual(commitment);
    expect(validateModelOutput("slides", { slides: [{ title: "t", content: ["a", "b", "c"] }] })).toEqual({ slides: [{ title: "t", content: ["a", "b", "c"] }] });
    expect(validateModelOutput("spec", { spec: "# Spec" })).toEqual({ spec: "# Spec" });
  });

  it("rejects wrong shapes", () => {
    expect(validateModelOutput("lanes", null)).toBeNull();
    expect(validateModelOutput("lanes", { lanes: [] })).toBeNull();
    expect(validateModelOutput("lanes", { lanes: [{ id: "x" }] })).toBeNull();
    expect(validateModelOutput("tradeoffs", { tradeoffs: [{ ...tradeoff("a"), userUrgency: { level: "huge", explanation: "x" } }] })).toBeNull();
    expect(validateModelOutput("commitment", { ...commitment, notBuilding: [] })).toBeNull();
    expect(validateModelOutput("commitment", { ...commitment, nextStep: "" })).toBeNull();
    expect(validateModelOutput("slides", { slides: [{ title: "t", content: [] }] })).toBeNull();
    expect(validateModelOutput("spec", { spec: "  " })).toBeNull();
  });

  it("fills a missing lane id and trims strings", () => {
    const out = validateModelOutput("lanes", { lanes: [{ targetUser: " a ", coreProblem: "b", primaryAction: "c" }] }) as { lanes: { id: string; targetUser: string }[] };
    expect(out.lanes[0]).toMatchObject({ id: "lane-1", targetUser: "a" });
  });
});
