import type { CommitmentOutput, LaneTradeoffs, MVPLane, MVPSlide } from "@/types/mvp";
import { findSampleByLanes, nearestSample, type SampleIdea } from "@/data/samples";

/** Built-in results used when AI is unavailable. Everything here is pure and deterministic. */

export function sampleLanesFor(idea: string): { sample: SampleIdea; lanes: MVPLane[] } {
  const sample = nearestSample(idea);
  return { sample, lanes: sample.lanes.map((l) => ({ ...l })) };
}

/** Sample tradeoffs when the lanes are a sample's; otherwise neutral ratings so the flow still works. */
export function fallbackTradeoffs(lanes: MVPLane[]): LaneTradeoffs[] {
  const sample = findSampleByLanes(lanes);
  if (sample) return lanes.map((l) => sample.tradeoffs.find((t) => t.laneId === l.id) as LaneTradeoffs);
  return lanes.map((l) => {
    const mid = { level: "medium" as const, explanation: "Not rated automatically: use your own judgement and the weights." };
    return { laneId: l.id, userUrgency: mid, easeOfValidation: mid, scopeDiscipline: mid, differentiation: mid, founderLeverage: mid };
  });
}

const GENERIC_NOT_BUILDING = ["Accounts and logins", "Payments", "A mobile app", "Admin dashboards and analytics"];

export function fallbackCommitment(lane: MVPLane): CommitmentOutput {
  const sample = findSampleByLanes([lane]);
  const known = sample?.commitments[lane.id];
  if (known) return { ...known, notBuilding: [...known.notBuilding] };
  return {
    targetUser: lane.targetUser,
    coreProblem: lane.coreProblem,
    oneActionMVP: lane.primaryAction,
    notBuilding: [...GENERIC_NOT_BUILDING],
    biggestRisk: "The people you picked may not care enough about this problem to change what they do today.",
    nextStep: "This week, talk to five people who fit the target user and ask them to try the one action by hand.",
  };
}

const trim = (s: string) => s.replace(/[.\s]+$/, "");

export function buildSlides(c: CommitmentOutput): MVPSlide[] {
  return [
    { title: "The Problem", content: [`Who: ${trim(c.targetUser)}.`, `Pain: ${trim(c.coreProblem)}.`, "This hurts every time it comes up, and people work around it today."] },
    { title: "Current Solutions", content: ["People rely on workarounds, generic tools or doing nothing.", "None of them focus on this one group and this one problem.", "That gap is where a focused MVP can win."] },
    { title: "Our MVP Approach", content: [`One action: ${trim(c.oneActionMVP)}.`, "Everything else waits until this one action works.", `Not building: ${c.notBuilding.map(trim).join("; ")}.`] },
    { title: "User Flow", content: ["1. A person from the target group arrives with the problem.", `2. They take the one action: ${trim(c.oneActionMVP)}.`, "3. They get a clear result straight away.", "4. We ask what worked and what did not."] },
    { title: "Success Criteria", content: ["Most people who start the flow finish it.", "A clear share say they would use it again or pay for it.", `We learn whether this risk is real: ${trim(c.biggestRisk)}.`] },
    { title: "Next Validation Step", content: [trim(c.nextStep) + ".", "Write down what you expect before you start.", "Decide in advance what result would make you continue."] },
  ];
}

export function buildSpec(c: CommitmentOutput, idea?: string): string {
  return `# MVP Specification
${idea ? `\n> ${idea.trim()}\n` : ""}
## Problem statement
${c.coreProblem}

## Target user
${c.targetUser}

## MVP definition
${c.oneActionMVP}

## What we are not building
${c.notBuilding.map((n) => `- ${n}`).join("\n")}

## Success criteria
- Most people who start the flow complete the one action.
- A meaningful share of them say they would use it again or pay for it.
- You can name what you learned about the biggest risk below.

## Key assumptions
- The target user feels this problem often enough to try a new solution.
- The one action is enough to deliver value without any other feature.

## Biggest risk
${c.biggestRisk}

## Next milestone
${c.nextStep}
`;
}
