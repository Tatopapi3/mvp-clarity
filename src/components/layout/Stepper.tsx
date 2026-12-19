import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const FLOW_STEPS = [
  { id: "idea-input", label: "Idea" },
  { id: "lane-generation", label: "Lanes" },
  { id: "tradeoff-evaluation", label: "Compare" },
  { id: "recommendation", label: "Decide" },
] as const;

/** 1-based position of a step id in the guided flow, or 0 when it is outside it. */
export const stepNumber = (id: string) => FLOW_STEPS.findIndex((s) => s.id === id) + 1;

/**
 * Labelled progress through the guided flow. Desktop shows every step; phones show "Step 2 of 4 · Lanes"
 * with a bar so nothing is cramped. `current` is 1-based; pass 5 for "all done".
 */
export function Stepper({ current, className }: { current: number; className?: string }) {
  const total = FLOW_STEPS.length;
  const shown = Math.min(Math.max(current, 1), total);
  return (
    <nav aria-label="Progress" className={cn("w-full", className)}>
      {/* compact (phones) */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-semibold text-foreground">Step {shown} of {total}</span>
          <span className="text-muted-foreground">{FLOW_STEPS[shown - 1].label}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={shown} aria-label={`Step ${shown} of ${total}: ${FLOW_STEPS[shown - 1].label}`}>
          <div className="h-full rounded-full gradient-fill transition-[width] duration-500" style={{ width: `${(shown / total) * 100}%` }} />
        </div>
      </div>

      {/* full (sm and up) */}
      <ol className="hidden items-center sm:flex">
        {FLOW_STEPS.map((step, i) => {
          const n = i + 1;
          const done = current > n;
          const active = current === n;
          return (
            <li key={step.id} className="flex flex-1 items-center last:flex-none" aria-current={active ? "step" : undefined}>
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    done && "bg-accent text-accent-foreground",
                    active && "bg-accent text-accent-foreground ring-4 ring-accent/20",
                    !done && !active && "border border-border bg-surface text-muted-foreground"
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : n}
                </span>
                <span className={cn("text-sm font-semibold", active ? "text-foreground" : done ? "text-foreground/80" : "text-muted-foreground")}>
                  {step.label}
                  <span className="sr-only">{done ? " (completed)" : active ? " (current step)" : ""}</span>
                </span>
              </span>
              {n < total && <span aria-hidden className={cn("mx-3 h-px flex-1 transition-colors", done ? "bg-accent" : "bg-border")} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
