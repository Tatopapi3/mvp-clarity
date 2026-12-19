import { Button } from '@/components/ui/button';
import { MVPLane, LaneTradeoffs } from '@/types/mvp';
import { CRITERIA, CriterionKey, DEFAULT_WEIGHTS, WEIGHT_DEFAULT, WEIGHT_MAX, WEIGHT_MIN, Weights, scoreLane } from '@/lib/scoring';
import { ArrowLeft, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TradeoffEvaluationScreenProps {
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  onRecommendation: () => void;
  onBack: () => void;
  onHome: () => void;
  /** How much each criterion matters to you (1-5). Defaults to 3 for all, which is a plain sum. */
  weights?: Weights;
  onWeightChange?: (key: CriterionKey, value: number) => void;
  onResetWeights?: () => void;
}

function RatingBadge({ level, explanation }: { level: 'low' | 'medium' | 'high'; explanation: string }) {
  return (
    <div className="group relative">
      <span
        className={cn(
          'inline-flex px-2.5 py-1 rounded-md text-xs font-medium capitalize',
          level === 'low' && 'bg-muted text-muted-foreground',
          level === 'medium' && 'bg-warning/15 text-warning-dark',
          level === 'high' && 'bg-success/15 text-success'
        )}
      >
        {level}
      </span>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-foreground text-background text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
        {explanation}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-foreground" />
      </div>
    </div>
  );
}

export function TradeoffEvaluationScreen({ lanes, tradeoffs, onRecommendation, onBack, onHome, weights = DEFAULT_WEIGHTS, onWeightChange, onResetWeights }: TradeoffEvaluationScreenProps) {
  const scores = tradeoffs.map((t) => scoreLane(t, weights));
  const best = Math.max(0, ...scores.map((x) => x.total));
  const customised = CRITERIA.some((c) => weights[c.key] !== WEIGHT_DEFAULT);
  return (
    <div className="min-h-screen flex flex-col px-6 py-12 animate-fade-in">
      {/* Navigation buttons */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </button>
        <button
          onClick={onHome}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <Home className="w-4 h-4 mr-2" />
          Home
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center max-w-5xl mx-auto w-full">
        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-12">
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-muted" />
        </div>

        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-4">
          Compare the tradeoffs
        </h2>

        <p className="text-muted-foreground text-center mb-12 max-w-xl">
          Hover over each rating to see the reasoning. No lane is perfect—we're finding the strongest starting point.
          Set how much each criterion matters to you (1 to 5) and the scores update.
        </p>

        {/* Comparison table */}
        <div className="w-full overflow-x-auto mb-12">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground border-b border-border">
                  Criteria
                </th>
                {lanes.map((lane, index) => (
                  <th key={lane.id} className="text-center py-4 px-4 border-b border-border max-w-[200px]">
                    <div className="text-sm font-medium text-foreground">Lane {index + 1}</div>
                    <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{lane.targetUser}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CRITERIA.map((criterion) => (
                <tr key={criterion.key} className="hover:bg-muted/30 transition-colors">
                  <td className="py-4 px-4 border-b border-border">
                    <div className="font-medium text-sm text-foreground">{criterion.label}</div>
                    <div className="text-xs text-muted-foreground">{criterion.description}</div>
                    {onWeightChange && (
                      <div className="mt-2 flex items-center gap-1" role="group" aria-label={`Importance of ${criterion.label}`}>
                        <span className="text-[10px] uppercase tracking-wide text-muted-foreground mr-1">Matters</span>
                        {Array.from({ length: WEIGHT_MAX - WEIGHT_MIN + 1 }, (_, i) => i + WEIGHT_MIN).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => onWeightChange(criterion.key, n)}
                            aria-pressed={weights[criterion.key] === n}
                            aria-label={`${criterion.label} importance ${n} of ${WEIGHT_MAX}`}
                            className={cn(
                              'w-6 h-6 rounded text-xs font-medium border transition-colors',
                              weights[criterion.key] === n ? 'bg-accent text-accent-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent'
                            )}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                  {tradeoffs.map((tradeoff) => {
                    const rating = tradeoff[criterion.key as keyof Omit<LaneTradeoffs, 'laneId'>];
                    return (
                      <td key={tradeoff.laneId} className="text-center py-4 px-4 border-b border-border">
                        <RatingBadge level={rating.level} explanation={rating.explanation} />
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-muted/30">
                <td className="py-4 px-4">
                  <div className="font-medium text-sm text-foreground">Weighted score</div>
                  <div className="text-xs text-muted-foreground">{customised ? 'Using your priorities' : 'All criteria equal'}</div>
                  {customised && onResetWeights && (
                    <button type="button" onClick={onResetWeights} className="mt-1 text-xs text-accent hover:underline">Reset priorities</button>
                  )}
                </td>
                {scores.map((sc) => (
                  <td key={sc.laneId} className="text-center py-4 px-4">
                    <div className={cn('text-lg font-semibold', sc.total === best ? 'text-accent' : 'text-foreground')}>{sc.percent}%</div>
                    <div className="text-xs text-muted-foreground">{sc.total} of {sc.max}</div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* CTA */}
        <Button variant="hero" onClick={onRecommendation}>
          See recommendation
        </Button>
      </div>
    </div>
  );
}
