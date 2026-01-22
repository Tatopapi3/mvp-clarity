import { MVPLane, LaneTradeoffs, CommitmentOutput, MVPSlide } from '@/types/mvp';

export function generateMockLanes(idea: string): MVPLane[] {
  // Simulated AI response based on the idea
  return [
    {
      id: 'lane-1',
      targetUser: 'Solo founders with a validated idea but no technical skills',
      coreProblem: 'They spend weeks researching tools instead of building and testing',
      primaryAction: 'Answer 5 questions and receive a curated tech stack recommendation',
    },
    {
      id: 'lane-2',
      targetUser: 'First-time founders overwhelmed by MVP scope',
      coreProblem: 'They try to build everything and ship nothing',
      primaryAction: 'Force-rank features and get a ruthless "build this first" list',
    },
    {
      id: 'lane-3',
      targetUser: 'Founders who have started building but lost direction',
      coreProblem: 'They keep adding features without validating core assumptions',
      primaryAction: 'Audit current progress and get a single next validation step',
    },
  ];
}

export function generateMockTradeoffs(lanes: MVPLane[]): LaneTradeoffs[] {
  return [
    {
      laneId: 'lane-1',
      userUrgency: { level: 'medium', explanation: 'Frustration exists but not acute pain' },
      easeOfValidation: { level: 'high', explanation: 'Can test with a simple survey or landing page' },
      scopeDiscipline: { level: 'high', explanation: 'Very narrow scope, easy to constrain' },
      differentiation: { level: 'low', explanation: 'Many existing resources offer similar guidance' },
      founderLeverage: { level: 'medium', explanation: 'Requires some technical knowledge to curate well' },
    },
    {
      laneId: 'lane-2',
      userUrgency: { level: 'high', explanation: 'Scope paralysis is immediate and blocking' },
      easeOfValidation: { level: 'high', explanation: 'Can validate with a simple prioritization exercise' },
      scopeDiscipline: { level: 'medium', explanation: 'Temptation to add smart prioritization features' },
      differentiation: { level: 'medium', explanation: 'Unique framing around forced decisions' },
      founderLeverage: { level: 'high', explanation: 'No special skills required beyond product sense' },
    },
    {
      laneId: 'lane-3',
      userUrgency: { level: 'high', explanation: 'Immediate pain for stuck founders' },
      easeOfValidation: { level: 'medium', explanation: 'Requires more context gathering' },
      scopeDiscipline: { level: 'low', explanation: 'Risk of scope creep into full coaching' },
      differentiation: { level: 'high', explanation: 'Personal audit approach is unique' },
      founderLeverage: { level: 'low', explanation: 'Requires significant product expertise' },
    },
  ];
}

export function getRecommendedLaneId(tradeoffs: LaneTradeoffs[]): string {
  // Simple scoring: High = 3, Medium = 2, Low = 1
  const scores = tradeoffs.map(t => {
    const score = (level: 'low' | 'medium' | 'high') => 
      level === 'high' ? 3 : level === 'medium' ? 2 : 1;
    
    return {
      laneId: t.laneId,
      total: score(t.userUrgency.level) + 
             score(t.easeOfValidation.level) + 
             score(t.scopeDiscipline.level) + 
             score(t.differentiation.level) + 
             score(t.founderLeverage.level),
    };
  });

  return scores.sort((a, b) => b.total - a.total)[0].laneId;
}

export function generateCommitment(lane: MVPLane): CommitmentOutput {
  return {
    targetUser: lane.targetUser,
    coreProblem: lane.coreProblem,
    oneActionMVP: lane.primaryAction,
    notBuilding: [
      'User accounts or saved progress',
      'Integration with third-party tools',
      'AI-powered personalization',
      'Community features or forums',
    ],
    biggestRisk: 'Users may want more guidance after receiving the initial output. Validate whether the single action creates enough value to warrant engagement.',
    nextStep: 'Create a simple landing page describing the value proposition and collect 20 email signups from target users within 1 week.',
  };
}

export function generateSlides(commitment: CommitmentOutput): MVPSlide[] {
  return [
    {
      title: 'The Problem',
      content: [
        `Target user: ${commitment.targetUser}`,
        `Pain point: ${commitment.coreProblem}`,
        'This problem blocks them from making progress on their core goal.',
      ],
    },
    {
      title: 'Current Solutions Fall Short',
      content: [
        'Existing options require too much time investment',
        'Generic advice doesn\'t address their specific situation',
        'Analysis paralysis leads to inaction',
      ],
    },
    {
      title: 'Our MVP Approach',
      content: [
        `One action: ${commitment.oneActionMVP}`,
        'No feature bloat. No endless options.',
        'A single, focused outcome that creates immediate value.',
      ],
    },
    {
      title: 'User Flow',
      content: [
        '1. User arrives with their challenge',
        '2. Answer a focused set of questions',
        '3. Receive a clear, actionable recommendation',
        '4. Take immediate next step with confidence',
      ],
    },
    {
      title: 'Success Criteria',
      content: [
        '70% of users complete the full flow',
        '50% report the output was actionable',
        '25% take a concrete action within 48 hours',
        'Net Promoter Score > 40',
      ],
    },
    {
      title: 'Next Validation Step',
      content: [
        `Action: ${commitment.nextStep}`,
        'Timeline: 1 week',
        'Success metric: Validated interest from target users',
        'Decision gate: Proceed only if metric is met',
      ],
    },
  ];
}

export function generateSpec(commitment: CommitmentOutput): string {
  return `
# MVP Specification

## Problem Statement
${commitment.coreProblem}

## Target User
${commitment.targetUser}

## MVP Definition
${commitment.oneActionMVP}

## What We're NOT Building
${commitment.notBuilding.map(item => `- ${item}`).join('\n')}

## Success Criteria
- Users complete the core action
- Users find the output actionable
- Measurable engagement within 48 hours

## Key Assumptions
1. The target user has this problem frequently
2. A single action can provide meaningful value
3. Users will trust a new tool with their decision

## Biggest Risk
${commitment.biggestRisk}

## Next Milestone
${commitment.nextStep}
  `.trim();
}
