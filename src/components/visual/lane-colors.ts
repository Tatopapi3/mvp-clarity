/** Each lane keeps one colour across the whole flow (lane cards, score bars, override picker). */
export const LANE_COLORS = ["hsl(var(--crit-1))", "hsl(var(--crit-2))", "hsl(var(--crit-4))"] as const;
export const laneColor = (index: number) => LANE_COLORS[index % LANE_COLORS.length];

/** The five scoring criteria, in CRITERIA order. */
export const CRITERION_COLORS: Record<string, string> = {
  userUrgency: "hsl(var(--crit-1))",
  easeOfValidation: "hsl(var(--crit-2))",
  scopeDiscipline: "hsl(var(--crit-3))",
  differentiation: "hsl(var(--crit-4))",
  founderLeverage: "hsl(var(--crit-5))",
};
