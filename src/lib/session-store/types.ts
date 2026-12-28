import type { AppStep, CommitmentOutput, LaneTradeoffs, MVPLane, MVPSlide } from "@/types/mvp";

export interface MVPSession {
  id: string;
  user_id: string;
  title: string;
  idea: string;
  current_step: string;
  lanes: MVPLane[] | null;
  tradeoffs: LaneTradeoffs[] | null;
  selected_lane: MVPLane | null;
  commitment: CommitmentOutput | null;
  slides: MVPSlide[] | null;
  spec: string | null;
  created_at: string;
  updated_at: string;
}

export type SessionUpdate = Partial<{
  title: string;
  idea: string;
  current_step: string;
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  selected_lane: MVPLane;
  commitment: CommitmentOutput;
  slides: MVPSlide[];
  spec: string;
}>;

export interface SessionState {
  idea: string;
  currentStep: AppStep;
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  selectedLane: MVPLane | null;
  commitment: CommitmentOutput | null;
  slides: MVPSlide[];
  spec: string;
}

/** Where saved sessions live. The demo uses the browser; the full app uses Supabase. Same shape either way. */
export interface SessionStore {
  readonly kind: "local" | "supabase";
  /** Newest first. */
  list(): Promise<MVPSession[]>;
  create(idea: string): Promise<MVPSession>;
  update(id: string, updates: SessionUpdate): Promise<boolean>;
  remove(id: string): Promise<boolean>;
}

export const titleFromIdea = (idea: string) => (idea.length > 50 ? idea.slice(0, 47) + "..." : idea);
