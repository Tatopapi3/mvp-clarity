import type { CommitmentOutput } from "@/types/mvp";

/** The one-page commitment as plain markdown, for "Download my commitment". */
export function buildCommitmentMarkdown(c: CommitmentOutput, idea?: string): string {
  const lines = [
    "# My MVP commitment",
    "",
    ...(idea?.trim() ? [`> ${idea.trim()}`, ""] : []),
    "## The one action",
    c.oneActionMVP,
    "",
    "## Target user",
    c.targetUser,
    "",
    "## Core problem",
    c.coreProblem,
    "",
    "## What I am NOT building",
    ...c.notBuilding.map((n) => `- ${n}`),
    "",
    "## Biggest risk",
    c.biggestRisk,
    "",
    "## Next step",
    c.nextStep,
    "",
    "---",
    "Made with MVP Clarity (demo).",
    "",
  ];
  return lines.join("\n");
}

export function commitmentFilename(): string {
  return "my-mvp-commitment.md";
}
