import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { CRITERIA, WEIGHT_DEFAULT, criterionBreakdown, scoreLane, type Weights } from "@/lib/scoring";
import type { LaneTradeoffs, MVPLane } from "@/types/mvp";
import { CRITERION_COLORS, laneColor } from "./lane-colors";

interface ScoreBoardProps {
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  weights: Weights;
  onResetWeights?: () => void;
  className?: string;
}

/**
 * The weighted score for every lane as a segmented bar: each coloured slice is one criterion's contribution
 * (rating x how much you said it matters), so you can see WHY a lane leads, not just that it does.
 */
export function ScoreBoard({ lanes, tradeoffs, weights, onResetWeights, className }: ScoreBoardProps) {
  const scores = tradeoffs.map((t) => scoreLane(t, weights));
  const best = Math.max(0, ...scores.map((s) => s.total));
  const customised = CRITERIA.some((c) => weights[c.key] !== WEIGHT_DEFAULT);
  const winners = scores.filter((s) => s.total === best).length;

  return (
    <section aria-labelledby="scoreboard-title" className={cn("surface p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id="scoreboard-title" className="t-title">Weighted score</h2>
          <p className="t-small text-muted-foreground">{customised ? "Using your priorities" : "All criteria equal"}</p>
        </div>
        {customised && onResetWeights && (
          <button type="button" onClick={onResetWeights} className="rounded-lg px-2 py-1 text-sm font-semibold text-accent-text hover:bg-accent/10">
            Reset priorities
          </button>
        )}
      </div>

      <ul className="mt-5 space-y-4">
        {tradeoffs.map((t, i) => {
          const sc = scores[i];
          const lane = lanes.find((l) => l.id === t.laneId);
          const parts = criterionBreakdown(t, weights);
          const isBest = sc.total === best && winners === 1;
          return (
            <li key={t.laneId}>
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: laneColor(i) }} />
                  <span className="shrink-0 text-sm font-bold">Lane {i + 1}</span>
                  {lane && <span className="hidden truncate text-sm text-muted-foreground sm:inline">{lane.targetUser}</span>}
                  {isBest && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-bold text-accent-text">
                      <Trophy className="h-3 w-3" aria-hidden /> Top
                    </span>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <span className={cn("text-lg font-extrabold tabular-nums", isBest ? "text-accent-text" : "text-foreground")}>{sc.percent}%</span>
                  <span className="ml-2 text-xs tabular-nums text-muted-foreground">{sc.total} of {sc.max}</span>
                </div>
              </div>
              <div
                role="img"
                aria-label={`Lane ${i + 1}: ${sc.total} of ${sc.max} points. ${parts
                  .map((p) => `${CRITERIA.find((c) => c.key === p.key)!.label} ${p.points} of ${p.max}`)
                  .join(", ")}`}
                className="mt-2 flex h-3.5 w-full gap-px overflow-hidden rounded-full bg-muted"
              >
                {parts.map((p) => (
                  <span
                    key={p.key}
                    className="h-full origin-left animate-grow-x first:rounded-l-full"
                    style={{ width: `${sc.max ? (p.points / sc.max) * 100 : 0}%`, background: CRITERION_COLORS[p.key] }}
                  />
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      <ul aria-label="Colour key" className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border pt-4">
        {CRITERIA.map((c) => (
          <li key={c.key} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: CRITERION_COLORS[c.key] }} />
            {c.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
