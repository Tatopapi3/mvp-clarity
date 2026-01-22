export interface MVPLane {
  id: string;
  targetUser: string;
  coreProblem: string;
  primaryAction: string;
}

export interface TradeoffRating {
  level: 'low' | 'medium' | 'high';
  explanation: string;
}

export interface LaneTradeoffs {
  laneId: string;
  userUrgency: TradeoffRating;
  easeOfValidation: TradeoffRating;
  scopeDiscipline: TradeoffRating;
  differentiation: TradeoffRating;
  founderLeverage: TradeoffRating;
}

export interface CommitmentOutput {
  targetUser: string;
  coreProblem: string;
  oneActionMVP: string;
  notBuilding: string[];
  biggestRisk: string;
  nextStep: string;
}

export interface MVPSlide {
  title: string;
  content: string[];
}

export interface AppState {
  step: AppStep;
  idea: string;
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  recommendedLaneId: string;
  selectedLaneId: string;
  overrideReason: string;
  commitment: CommitmentOutput | null;
  slides: MVPSlide[];
}

export type AppStep = 
  | 'landing'
  | 'idea-input'
  | 'lane-generation'
  | 'tradeoff-evaluation'
  | 'recommendation'
  | 'commitment-output'
  | 'slides'
  | 'spec';
