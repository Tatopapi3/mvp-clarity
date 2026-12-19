import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { TradeoffEvaluationScreen } from "@/components/screens/TradeoffEvaluationScreen";
import { DEFAULT_WEIGHTS } from "@/lib/scoring";
import type { LaneTradeoffs, MVPLane, TradeoffRating } from "@/types/mvp";

const r = (level: TradeoffRating["level"]): TradeoffRating => ({ level, explanation: `${level} because` });
const lanes: MVPLane[] = [
  { id: "a", targetUser: "Freelancers", coreProblem: "p", primaryAction: "x" },
  { id: "b", targetUser: "Agencies", coreProblem: "p", primaryAction: "y" },
];
const tradeoffs: LaneTradeoffs[] = [
  { laneId: "a", userUrgency: r("high"), easeOfValidation: r("high"), scopeDiscipline: r("low"), differentiation: r("low"), founderLeverage: r("low") },
  { laneId: "b", userUrgency: r("low"), easeOfValidation: r("low"), scopeDiscipline: r("high"), differentiation: r("high"), founderLeverage: r("high") },
];

const base = { lanes, tradeoffs, onRecommendation: vi.fn(), onBack: vi.fn(), onHome: vi.fn() };

describe("TradeoffEvaluationScreen", () => {
  it("shows a weighted score per lane, equal-weight by default", () => {
    render(<TradeoffEvaluationScreen {...base} />);
    expect(screen.getByText("Weighted score")).toBeInTheDocument();
    expect(screen.getByText("All criteria equal")).toBeInTheDocument();
    expect(screen.getByText("27 of 45")).toBeInTheDocument(); // lane a: (3+3+1+1+1) x 3
    expect(screen.getByText("33 of 45")).toBeInTheDocument(); // lane b: (1+1+3+3+3) x 3
  });

  it("lets you set how much each criterion matters and reports the change", () => {
    const onWeightChange = vi.fn();
    render(<TradeoffEvaluationScreen {...base} onWeightChange={onWeightChange} />);
    fireEvent.click(screen.getByRole("button", { name: "User Urgency importance 5 of 5" }));
    expect(onWeightChange).toHaveBeenCalledWith("userUrgency", 5);
    expect(screen.getByRole("button", { name: "User Urgency importance 3 of 5" })).toHaveAttribute("aria-pressed", "true");
  });

  it("recomputes the scores from the weights and offers a reset when they are customised", () => {
    const onReset = vi.fn();
    const weights = { ...DEFAULT_WEIGHTS, userUrgency: 5, easeOfValidation: 5 };
    render(<TradeoffEvaluationScreen {...base} weights={weights} onWeightChange={vi.fn()} onResetWeights={onReset} />);
    expect(screen.getByText("Using your priorities")).toBeInTheDocument();
    // lane a: (3+3)x5 + (1+1+1)x3 = 39 of 57 ; lane b: (1+1)x5 + (3+3+3)x3 = 37 of 57
    expect(screen.getByText("39 of 57")).toBeInTheDocument();
    expect(screen.getByText("37 of 57")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset priorities" }));
    expect(onReset).toHaveBeenCalled();
  });

  it("calls onRecommendation from the call-to-action", () => {
    const onRecommendation = vi.fn();
    render(<TradeoffEvaluationScreen {...base} onRecommendation={onRecommendation} />);
    fireEvent.click(screen.getByRole("button", { name: "See recommendation" }));
    expect(onRecommendation).toHaveBeenCalled();
  });
});
