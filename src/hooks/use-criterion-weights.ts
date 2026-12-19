import { useCallback, useState } from "react";
import { CriterionKey, DEFAULT_WEIGHTS, Weights, clampWeight, normalizeWeights } from "@/lib/scoring";

const KEY = "mvp-clarity:weights";

function read(): Weights {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? normalizeWeights(JSON.parse(raw)) : { ...DEFAULT_WEIGHTS };
  } catch {
    return { ...DEFAULT_WEIGHTS };
  }
}

/** The founder's priorities (1-5 per criterion), remembered in this browser. Old sessions simply use the defaults. */
export function useCriterionWeights() {
  const [weights, setWeights] = useState<Weights>(read);

  const setWeight = useCallback((key: CriterionKey, value: number) => {
    setWeights((prev) => {
      const next = { ...prev, [key]: clampWeight(value) };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setWeights({ ...DEFAULT_WEIGHTS });
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  }, []);

  return { weights, setWeight, reset };
}
