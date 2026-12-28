import { supabase } from "@/integrations/supabase/client";
import type { CommitmentOutput, LaneTradeoffs, MVPLane, MVPSlide } from "@/types/mvp";
import { titleFromIdea, type MVPSession, type SessionStore, type SessionUpdate } from "./types";

type Row = Record<string, unknown> & { id: string };

function toSession(row: Row): MVPSession {
  return {
    ...(row as unknown as MVPSession),
    lanes: row.lanes as unknown as MVPLane[] | null,
    tradeoffs: row.tradeoffs as unknown as LaneTradeoffs[] | null,
    selected_lane: row.selected_lane as unknown as MVPLane | null,
    commitment: row.commitment as unknown as CommitmentOutput | null,
    slides: row.slides as unknown as MVPSlide[] | null,
  };
}

/** The signed-in app: each user's sessions live in the `mvp_sessions` table (Row Level Security keeps them private). */
export function createSupabaseSessionStore(userId: string): SessionStore {
  return {
    kind: "supabase",
    async list() {
      const { data, error } = await supabase.from("mvp_sessions").select("*").eq("user_id", userId).order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => toSession(r as unknown as Row));
    },
    async create(idea) {
      const { data, error } = await supabase
        .from("mvp_sessions")
        .insert({ user_id: userId, title: titleFromIdea(idea), idea, current_step: "idea-input" })
        .select()
        .single();
      if (error) throw error;
      return toSession(data as unknown as Row);
    },
    async update(id, updates: SessionUpdate) {
      const clean = Object.fromEntries(Object.entries(updates).filter(([, v]) => v !== undefined));
      const { error } = await supabase.from("mvp_sessions").update(clean as never).eq("id", id).eq("user_id", userId);
      if (error) throw error;
      return true;
    },
    async remove(id) {
      const { error } = await supabase.from("mvp_sessions").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
      return true;
    },
  };
}
