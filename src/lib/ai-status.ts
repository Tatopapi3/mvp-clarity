/** Tiny event channel so the UI can say when a built-in sample answer was used instead of AI. */
export type AiStatus = "ai" | "fallback";
type Listener = (status: AiStatus) => void;
const listeners = new Set<Listener>();

export function onAiStatus(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reportAiStatus(status: AiStatus) {
  listeners.forEach((l) => l(status));
}
