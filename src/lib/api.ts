import { supabase } from "@/integrations/supabase/client";
import { MVPLane, LaneTradeoffs, CommitmentOutput, MVPSlide } from "@/types/mvp";

export async function generateLanes(idea: string): Promise<MVPLane[]> {
  const { data, error } = await supabase.functions.invoke("generate-mvp", {
    body: { type: "lanes", idea },
  });

  if (error) throw new Error(error.message);
  if (data.error) throw new Error(data.error);
  
  return data.lanes;
}

export async function generateTradeoffs(idea: string, lanes: MVPLane[]): Promise<LaneTradeoffs[]> {
  const { data, error } = await supabase.functions.invoke("generate-mvp", {
    body: { type: "tradeoffs", idea, lanes },
  });

  if (error) throw new Error(error.message);
  if (data.error) throw new Error(data.error);
  
  return data.tradeoffs;
}

export async function generateCommitment(idea: string, selectedLane: MVPLane): Promise<CommitmentOutput> {
  const { data, error } = await supabase.functions.invoke("generate-mvp", {
    body: { type: "commitment", idea, selectedLane },
  });

  if (error) throw new Error(error.message);
  if (data.error) throw new Error(data.error);
  
  return data;
}

export async function generateSlides(commitment: CommitmentOutput): Promise<MVPSlide[]> {
  const { data, error } = await supabase.functions.invoke("generate-mvp", {
    body: { type: "slides", commitment },
  });

  if (error) throw new Error(error.message);
  if (data.error) throw new Error(data.error);
  
  return data.slides;
}

export async function generateSpec(commitment: CommitmentOutput): Promise<string> {
  const { data, error } = await supabase.functions.invoke("generate-mvp", {
    body: { type: "spec", commitment },
  });

  if (error) throw new Error(error.message);
  if (data.error) throw new Error(data.error);
  
  return data.spec;
}

export function getRecommendedLaneId(tradeoffs: LaneTradeoffs[]): string {
  const scores = tradeoffs.map((t) => {
    const score = (level: "low" | "medium" | "high") =>
      level === "high" ? 3 : level === "medium" ? 2 : 1;

    return {
      laneId: t.laneId,
      total:
        score(t.userUrgency.level) +
        score(t.easeOfValidation.level) +
        score(t.scopeDiscipline.level) +
        score(t.differentiation.level) +
        score(t.founderLeverage.level),
    };
  });

  return scores.sort((a, b) => b.total - a.total)[0].laneId;
}
