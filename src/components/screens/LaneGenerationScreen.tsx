import { ArrowRight, Users, AlertCircle, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MVPLane } from '@/types/mvp';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { ScreenFrame } from '@/components/layout/ScreenFrame';
import { laneColor } from '@/components/visual/lane-colors';

interface LaneGenerationScreenProps {
  lanes: MVPLane[];
  onEvaluate: () => void;
  onBack: () => void;
  /** Home now lives in the app header (the brand); kept so existing callers still type-check. */
  onHome?: () => void;
  isLoading?: boolean;
}

const FIELDS = [
  { key: 'targetUser', label: 'Target user', Icon: Users },
  { key: 'coreProblem', label: 'Core problem', Icon: AlertCircle },
  { key: 'primaryAction', label: 'Primary action', Icon: Zap },
] as const;

export function LaneGenerationScreen({ lanes, onEvaluate, onBack, isLoading = false }: LaneGenerationScreenProps) {
  return (
    <>
      {isLoading && <LoadingOverlay text="Evaluating tradeoffs..." />}
      <ScreenFrame
        step={2}
        onBack={onBack}
        backLabel="Edit my idea"
        eyebrow="Step 2 · Three starting points"
        title="Here are your MVP lanes"
        lead="These are different starting points, not final products. Each represents a focused way to begin."
        width="xl"
      >
        <ul className="grid gap-5 md:grid-cols-3">
          {lanes.map((lane, index) => (
            <li key={lane.id} className="animate-slide-up" style={{ animationDelay: `${index * 90}ms` }}>
              <article className="surface relative flex h-full flex-col overflow-hidden p-6">
                <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: laneColor(index) }} />
                <header className="mb-5 flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold text-white"
                    style={{ background: laneColor(index) }}
                  >
                    {index + 1}
                  </span>
                  <h2 className="text-base font-bold">Lane {index + 1}</h2>
                </header>

                <dl className="space-y-5">
                  {FIELDS.map(({ key, label, Icon }) => (
                    <div key={key} className="relative pl-7">
                      <Icon className="absolute left-0 top-0.5 h-4 w-4 text-muted-foreground" aria-hidden />
                      <dt className="t-label mb-1">{label}</dt>
                      <dd className="text-[15px] leading-snug text-foreground">{lane[key]}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex justify-center">
          <Button variant="hero" onClick={onEvaluate} disabled={isLoading} className="w-full !px-8 !py-5 sm:w-auto">
            Evaluate tradeoffs
            <ArrowRight aria-hidden />
          </Button>
        </div>
      </ScreenFrame>
    </>
  );
}
