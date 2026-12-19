import { useState } from 'react';
import { AlertCircle, Check, ShieldAlert, Sparkles, ThumbsUp, Users, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MVPLane, LaneTradeoffs } from '@/types/mvp';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { ScreenFrame } from '@/components/layout/ScreenFrame';
import { ScoreBoard } from '@/components/visual/ScoreBoard';
import { ScoreRing } from '@/components/visual/ScoreRing';
import { laneColor } from '@/components/visual/lane-colors';
import { cn } from '@/lib/utils';
import { CRITERIA, DEFAULT_WEIGHTS, Weights, laneHighlights, rankLanes } from '@/lib/scoring';

interface RecommendationScreenProps {
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  recommendedLaneId: string;
  weights?: Weights;
  onCommit: (laneId: string, overrideReason?: string) => void;
  onBack: () => void;
  /** Home now lives in the app header (the brand); kept so existing callers still type-check. */
  onHome?: () => void;
  isLoading?: boolean;
}

const labelOf = (key: string) => CRITERIA.find((c) => c.key === key)?.label ?? key;

const FIELDS = [
  { key: 'targetUser', label: 'Target user', Icon: Users },
  { key: 'coreProblem', label: 'Core problem', Icon: AlertCircle },
  { key: 'primaryAction', label: 'Primary action', Icon: Zap },
] as const;

export function RecommendationScreen({
  lanes,
  tradeoffs,
  recommendedLaneId,
  weights = DEFAULT_WEIGHTS,
  onCommit,
  onBack,
  isLoading = false,
}: RecommendationScreenProps) {
  const [selectedLaneId, setSelectedLaneId] = useState(recommendedLaneId);
  const [showOverride, setShowOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');

  const recommendedLane = lanes.find((l) => l.id === recommendedLaneId);
  const recommendedIndex = lanes.findIndex((l) => l.id === recommendedLaneId);
  const ranking = rankLanes(tradeoffs, weights);
  const topScore = ranking.find((r) => r.laneId === recommendedLaneId);
  const topTradeoff = tradeoffs.find((t) => t.laneId === recommendedLaneId);
  const highlights = topTradeoff ? laneHighlights(topTradeoff, weights) : { strengths: [], risks: [] };
  const tie = ranking.length > 1 && ranking.filter((r) => r.total === ranking[0].total).length > 1;

  const handleCommit = () => {
    if (selectedLaneId !== recommendedLaneId && !overrideReason.trim()) {
      return;
    }
    onCommit(selectedLaneId, selectedLaneId !== recommendedLaneId ? overrideReason : undefined);
  };

  return (
    <>
      {isLoading && <LoadingOverlay text="Generating commitment..." />}
      <ScreenFrame
        step={4}
        onBack={onBack}
        backLabel="Back to the tradeoffs"
        eyebrow="Step 4 · Your decision"
        title="Our recommendation"
        lead="Based on the tradeoffs, here's where we believe you should start."
        width="xl"
      >
        <div className="mx-auto max-w-3xl">
          {recommendedLane && (
            <article className="surface-tint relative overflow-hidden p-6 shadow-raised sm:p-8 animate-scale-in" aria-labelledby="rec-title">
              <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 gradient-fill" />
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div>
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden /> Recommended
                  </p>
                  <h2 id="rec-title" className="t-headline mt-3 flex items-center gap-3">
                    <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-extrabold text-white" style={{ background: laneColor(recommendedIndex) }}>
                      {recommendedIndex + 1}
                    </span>
                    Lane {recommendedIndex + 1}
                  </h2>
                </div>
                {topScore && <ScoreRing percent={topScore.percent} label={`Weighted score ${topScore.percent} percent`} />}
              </div>

              <dl className="mt-6 space-y-4">
                {FIELDS.map(({ key, label, Icon }) => (
                  <div key={key} className="relative pl-8">
                    <Icon className="absolute left-0 top-0.5 h-5 w-5 text-muted-foreground" aria-hidden />
                    <dt className="t-label mb-1">{label}</dt>
                    <dd className="text-[17px] leading-snug text-foreground">{recommendedLane[key]}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-7 rounded-2xl border border-border bg-background/60 p-5">
                <h3 className="text-sm font-bold">Why this lane?</h3>
                <p className="t-body mt-1.5 text-muted-foreground">
                  {topScore
                    ? `It has the highest weighted score across your five criteria: ${topScore.percent}% (${topScore.total} of ${topScore.max}).`
                    : 'It has the highest score across your five criteria.'}
                  {tie && ' Two lanes tie, so we picked the earlier one: you can override below.'}
                </p>
                {(highlights.strengths.length > 0 || highlights.risks.length > 0) && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {highlights.strengths.length > 0 && (
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-success-text"><ThumbsUp className="h-3.5 w-3.5" aria-hidden /> Strongest on</p>
                        <ul className="space-y-1 text-sm">
                          {highlights.strengths.map((k) => <li key={k}>{labelOf(k)}</li>)}
                        </ul>
                      </div>
                    )}
                    {highlights.risks.length > 0 && (
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-warning-dark"><ShieldAlert className="h-3.5 w-3.5" aria-hidden /> Watch out for</p>
                        <ul className="space-y-1 text-sm">
                          {highlights.risks.map((k) => <li key={k}>{labelOf(k)}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          )}

          <ScoreBoard lanes={lanes} tradeoffs={tradeoffs} weights={weights} className="mt-6" />

          {/* Decision */}
          {!showOverride ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button variant="hero" onClick={handleCommit} disabled={isLoading} className="flex-1 !py-5">
                <Check aria-hidden />
                Commit to this lane
              </Button>
              <Button variant="outline" size="xl" onClick={() => setShowOverride(true)} disabled={isLoading} className="flex-1 rounded-2xl">
                Override and choose another
              </Button>
            </div>
          ) : (
            <section className="mt-8 space-y-6 animate-fade-in" aria-labelledby="override-title">
              <div className="text-center">
                <h2 id="override-title" className="t-title">Choose a different lane</h2>
                <p className="t-body mt-1 text-muted-foreground">Select your preferred lane and explain your reasoning.</p>
              </div>

              <div role="radiogroup" aria-label="Lane to commit to" className="grid gap-3 md:grid-cols-3">
                {lanes.map((lane, index) => {
                  const selected = selectedLaneId === lane.id;
                  const pct = ranking.find((r) => r.laneId === lane.id)?.percent;
                  return (
                    <button
                      key={lane.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSelectedLaneId(lane.id)}
                      className={cn(
                        'surface relative overflow-hidden p-4 text-left transition-all hover:border-accent/50',
                        selected && 'border-accent bg-accent/5 ring-2 ring-accent/25'
                      )}
                    >
                      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: laneColor(index) }} />
                      <span className="flex items-center justify-between">
                        <span className="text-sm font-bold">Lane {index + 1}</span>
                        <span className="flex items-center gap-2 text-xs">
                          {pct !== undefined && <span className="font-bold tabular-nums text-muted-foreground">{pct}%</span>}
                          {lane.id === recommendedLaneId && <span className="rounded-full bg-accent/12 px-2 py-0.5 font-bold text-accent-text">Recommended</span>}
                        </span>
                      </span>
                      <span className="mt-2 line-clamp-3 block text-sm text-muted-foreground">{lane.primaryAction}</span>
                    </button>
                  );
                })}
              </div>

              {selectedLaneId !== recommendedLaneId && (
                <div>
                  <label htmlFor="override-reason" className="mb-2 block text-sm font-semibold">Why this lane instead of the recommendation?</label>
                  <Textarea
                    id="override-reason"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Why are you choosing this lane instead of the recommendation?"
                    className="min-h-[100px]"
                  />
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button variant="outline" size="xl" onClick={() => setShowOverride(false)} disabled={isLoading} className="flex-1 rounded-2xl">
                  Cancel
                </Button>
                <Button
                  variant="hero"
                  onClick={handleCommit}
                  disabled={(selectedLaneId !== recommendedLaneId && !overrideReason.trim()) || isLoading}
                  className="flex-1 !py-5"
                >
                  {`Commit to Lane ${lanes.findIndex((l) => l.id === selectedLaneId) + 1}`}
                </Button>
              </div>
            </section>
          )}
        </div>
      </ScreenFrame>
    </>
  );
}
