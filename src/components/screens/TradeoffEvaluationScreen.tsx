import { ArrowRight, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MVPLane, LaneTradeoffs } from '@/types/mvp';
import { CRITERIA, CriterionKey, DEFAULT_WEIGHTS, WEIGHT_MAX, WEIGHT_MIN, Weights } from '@/lib/scoring';
import { ScreenFrame } from '@/components/layout/ScreenFrame';
import { ScoreBoard } from '@/components/visual/ScoreBoard';
import { RatingMeter } from '@/components/visual/RatingMeter';
import { CRITERION_COLORS, laneColor } from '@/components/visual/lane-colors';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

interface TradeoffEvaluationScreenProps {
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  onRecommendation: () => void;
  onBack: () => void;
  /** Home now lives in the app header (the brand); kept so existing callers still type-check. */
  onHome?: () => void;
  /** How much each criterion matters to you (1-5). Defaults to 3 for all, which is a plain sum. */
  weights?: Weights;
  onWeightChange?: (key: CriterionKey, value: number) => void;
  onResetWeights?: () => void;
}

const LEVELS = Array.from({ length: WEIGHT_MAX - WEIGHT_MIN + 1 }, (_, i) => i + WEIGHT_MIN);

/** 1-5 importance picker. A button group (not hover tricks), so it works by keyboard and by touch. */
function WeightPicker({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={`Importance of ${label}`}>
      <span className="t-label mr-0.5">Matters</span>
      <div className="inline-flex rounded-lg bg-muted p-0.5">
        {LEVELS.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            aria-label={`${label} importance ${n} of ${WEIGHT_MAX}`}
            className={cn(
              'h-8 w-8 rounded-md text-xs font-bold tabular-nums transition-colors',
              value === n ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:bg-background hover:text-foreground'
            )}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A rating you can open. Radix Popover handles focus, Escape and touch, which the old hover tooltip never did. */
function RatingCell({ criterionLabel, laneLabel, level, explanation }: { criterionLabel: string; laneLabel: string; level: 'low' | 'medium' | 'high'; explanation: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${criterionLabel}, ${laneLabel}: ${level}. Show the reasoning`}
          className="group inline-flex items-center gap-2 rounded-xl border border-transparent px-2.5 py-2 transition-colors hover:border-border hover:bg-muted/60"
        >
          <RatingMeter level={level} />
          <Info className="h-3.5 w-3.5 text-muted-foreground/70 group-hover:text-foreground" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label={`${criterionLabel} for ${laneLabel}: reasoning`} className="w-72 text-sm leading-relaxed">
        <p className="t-label mb-1">{criterionLabel} · {laneLabel}</p>
        <p>{explanation}</p>
      </PopoverContent>
    </Popover>
  );
}

export function TradeoffEvaluationScreen({ lanes, tradeoffs, onRecommendation, onBack, weights = DEFAULT_WEIGHTS, onWeightChange, onResetWeights }: TradeoffEvaluationScreenProps) {
  const isMobile = useIsMobile();
  const rating = (t: LaneTradeoffs, key: CriterionKey) => t[key as keyof Omit<LaneTradeoffs, 'laneId'>];

  return (
    <ScreenFrame
      step={3}
      onBack={onBack}
      backLabel="Back to lanes"
      eyebrow="Step 3 · The tradeoffs"
      title="Compare the tradeoffs"
      lead="Open any rating to see the reasoning. No lane is perfect, we're finding the strongest starting point. Set how much each criterion matters to you (1 to 5) and the scores update."
      width="xl"
    >
      <ScoreBoard lanes={lanes} tradeoffs={tradeoffs} weights={weights} onResetWeights={onResetWeights} />

      {isMobile ? (
        <div className="mt-8 space-y-6">
          {onWeightChange && (
            <section className="surface p-5" aria-labelledby="priorities-title">
              <h2 id="priorities-title" className="t-title">What matters to you</h2>
              <p className="t-small mb-4 text-muted-foreground">Raise a criterion to make it count for more.</p>
              <ul className="space-y-4">
                {CRITERIA.map((c) => (
                  <li key={c.key}>
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                      <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: CRITERION_COLORS[c.key] }} />
                      {c.label}
                    </p>
                    <WeightPicker label={c.label} value={weights[c.key]} onChange={(n) => onWeightChange(c.key, n)} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tradeoffs.map((t, i) => {
            const lane = lanes.find((l) => l.id === t.laneId);
            return (
              <section key={t.laneId} className="surface relative overflow-hidden p-5" aria-labelledby={`lane-${t.laneId}`}>
                <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: laneColor(i) }} />
                <h2 id={`lane-${t.laneId}`} className="text-base font-bold">Lane {i + 1}</h2>
                {lane && <p className="t-small mb-4 text-muted-foreground">{lane.targetUser}</p>}
                <ul className="divide-y divide-border">
                  {CRITERIA.map((c) => {
                    const r = rating(t, c.key);
                    return (
                      <li key={c.key} className="py-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold">{c.label}</span>
                          <RatingMeter level={r.level} />
                        </div>
                        <p className="t-small mt-1 text-muted-foreground">{r.explanation}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="surface mt-8 overflow-hidden">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Ratings for each lane on five criteria, with how much each criterion matters to you</caption>
            <thead>
              <tr className="border-b border-border bg-surface-sunken/60">
                <th scope="col" className="px-5 py-4 text-sm font-semibold text-muted-foreground">Criteria</th>
                {lanes.map((lane, index) => (
                  <th key={lane.id} scope="col" className="px-3 py-4 align-bottom">
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: laneColor(index) }} />
                      Lane {index + 1}
                    </span>
                    <span className="mt-1 line-clamp-2 block max-w-[15rem] text-xs font-normal text-muted-foreground">{lane.targetUser}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CRITERIA.map((criterion) => (
                <tr key={criterion.key} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <th scope="row" className="px-5 py-4 align-top font-normal">
                    <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: CRITERION_COLORS[criterion.key] }} />
                      {criterion.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{criterion.description}</span>
                    {onWeightChange && (
                      <div className="mt-3">
                        <WeightPicker label={criterion.label} value={weights[criterion.key]} onChange={(n) => onWeightChange(criterion.key, n)} />
                      </div>
                    )}
                  </th>
                  {tradeoffs.map((tradeoff, index) => {
                    const r = rating(tradeoff, criterion.key);
                    return (
                      <td key={tradeoff.laneId} className="px-1.5 py-4 align-top">
                        <RatingCell criterionLabel={criterion.label} laneLabel={`Lane ${index + 1}`} level={r.level} explanation={r.explanation} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-10 flex justify-center">
        <Button variant="hero" onClick={onRecommendation} className="w-full !px-8 !py-5 sm:w-auto">
          See recommendation
          <ArrowRight aria-hidden />
        </Button>
      </div>
    </ScreenFrame>
  );
}
