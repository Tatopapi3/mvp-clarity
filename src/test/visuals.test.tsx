import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Stepper } from "@/components/layout/Stepper";
import { FLOW_STEPS, stepNumber } from "@/components/layout/flow";
import { ScoreBoard } from "@/components/visual/ScoreBoard";
import { RatingMeter } from "@/components/visual/RatingMeter";
import { RecommendationScreen } from "@/components/screens/RecommendationScreen";
import { DEFAULT_WEIGHTS } from "@/lib/scoring";
import type { LaneTradeoffs, MVPLane, TradeoffRating } from "@/types/mvp";

const r = (level: TradeoffRating["level"]): TradeoffRating => ({ level, explanation: `${level} because` });
const lanes: MVPLane[] = [
  { id: "a", targetUser: "Freelancers", coreProblem: "p-a", primaryAction: "x-a" },
  { id: "b", targetUser: "Agencies", coreProblem: "p-b", primaryAction: "x-b" },
];
const tradeoffs: LaneTradeoffs[] = [
  { laneId: "a", userUrgency: r("high"), easeOfValidation: r("high"), scopeDiscipline: r("low"), differentiation: r("low"), founderLeverage: r("low") },
  { laneId: "b", userUrgency: r("low"), easeOfValidation: r("low"), scopeDiscipline: r("high"), differentiation: r("high"), founderLeverage: r("high") },
];

describe("Stepper", () => {
  it("maps flow step ids to 1-based numbers", () => {
    expect(FLOW_STEPS.map((s) => stepNumber(s.id))).toEqual([1, 2, 3, 4]);
    expect(stepNumber("slides")).toBe(0);
  });

  it("marks the current step for assistive tech and says which are done", () => {
    render(<Stepper current={3} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[2]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(within(items[0]).getByText("(completed)")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
  });

  it("clamps out-of-range steps", () => {
    render(<Stepper current={9} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "4");
  });
});

describe("RatingMeter", () => {
  it("always writes the level out, never colour alone", () => {
    render(<><RatingMeter level="low" /><RatingMeter level="medium" /><RatingMeter level="high" /></>);
    for (const w of ["low", "medium", "high"]) expect(screen.getByText(w)).toBeInTheDocument();
  });
});

describe("ScoreBoard", () => {
  it("shows each lane's points once and marks a single winner", () => {
    render(<ScoreBoard lanes={lanes} tradeoffs={tradeoffs} weights={DEFAULT_WEIGHTS} />);
    expect(screen.getByText("27 of 45")).toBeInTheDocument();
    expect(screen.getByText("33 of 45")).toBeInTheDocument();
    expect(screen.getAllByText("Top")).toHaveLength(1);
    expect(screen.getByText("All criteria equal")).toBeInTheDocument();
  });

  it("does not crown anyone on a tie, and describes each bar in words", () => {
    const tie = [tradeoffs[0], { ...tradeoffs[0], laneId: "b" }];
    render(<ScoreBoard lanes={lanes} tradeoffs={tie} weights={DEFAULT_WEIGHTS} />);
    expect(screen.queryByText("Top")).toBeNull();
    const bar = screen.getAllByRole("img")[0];
    expect(bar.getAttribute("aria-label")).toMatch(/Lane 1: 27 of 45 points\. User Urgency 9 of 9/);
  });

  it("offers a reset only when priorities were changed", () => {
    const onReset = vi.fn();
    const { rerender } = render(<ScoreBoard lanes={lanes} tradeoffs={tradeoffs} weights={DEFAULT_WEIGHTS} onResetWeights={onReset} />);
    expect(screen.queryByRole("button", { name: "Reset priorities" })).toBeNull();
    rerender(<ScoreBoard lanes={lanes} tradeoffs={tradeoffs} weights={{ ...DEFAULT_WEIGHTS, userUrgency: 5 }} onResetWeights={onReset} />);
    fireEvent.click(screen.getByRole("button", { name: "Reset priorities" }));
    expect(onReset).toHaveBeenCalled();
    expect(screen.getByText("Using your priorities")).toBeInTheDocument();
  });
});

describe("RecommendationScreen", () => {
  const props = { lanes, tradeoffs, recommendedLaneId: "b", onCommit: vi.fn(), onBack: vi.fn() };

  it("explains the pick: score, strengths and watch-outs", () => {
    render(<RecommendationScreen {...props} />);
    expect(screen.getByText("Recommended")).toBeInTheDocument();
    expect(screen.getByText(/highest weighted score across your five criteria: 73%/)).toBeInTheDocument();
    expect(screen.getByText("Strongest on")).toBeInTheDocument();
    expect(screen.getByText("Watch out for")).toBeInTheDocument();
  });

  it("commits to the recommendation directly, but an override needs a reason first", () => {
    const onCommit = vi.fn();
    render(<RecommendationScreen {...props} onCommit={onCommit} />);
    fireEvent.click(screen.getByRole("button", { name: /Commit to this lane/ }));
    expect(onCommit).toHaveBeenCalledWith("b", undefined);

    fireEvent.click(screen.getByRole("button", { name: /Override and choose another/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Lane 1/ }));
    const commit = screen.getByRole("button", { name: "Commit to Lane 1" });
    expect(commit).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Why this lane instead/), { target: { value: "I know these users" } });
    expect(commit).toBeEnabled();
    fireEvent.click(commit);
    expect(onCommit).toHaveBeenLastCalledWith("a", "I know these users");
  });
});
