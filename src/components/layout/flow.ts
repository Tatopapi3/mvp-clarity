export const FLOW_STEPS = [
  { id: "idea-input", label: "Idea" },
  { id: "lane-generation", label: "Lanes" },
  { id: "tradeoff-evaluation", label: "Compare" },
  { id: "recommendation", label: "Decide" },
] as const;

/** 1-based position of a step id in the guided flow, or 0 when it is outside it. */
export const stepNumber = (id: string) => FLOW_STEPS.findIndex((s) => s.id === id) + 1;
