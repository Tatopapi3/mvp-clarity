import { Plus, Trash2, Clock, ChevronRight, Check, ArrowRight, Sparkles } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { MVPSession } from '@/hooks/use-mvp-sessions';
import { EmptyStackArt } from '@/components/visual/Illustrations';
import { FLOW_STEPS, stepNumber } from '@/components/layout/flow';
import { cn } from '@/lib/utils';
import type { SampleIdea } from '@/data/samples';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface SessionsListScreenProps {
  sessions: MVPSession[];
  isLoading: boolean;
  onNewSession: () => void;
  onLoadSession: (session: MVPSession) => void;
  onDeleteSession: (sessionId: string) => void;
  /** Sign out now lives in the app header; kept so existing callers still type-check. */
  onSignOut?: () => void;
  /** Demo mode: a landing with a clear "Try the demo" start and ready-made examples. */
  demo?: boolean;
  samples?: SampleIdea[];
  onStartSample?: (sample: SampleIdea) => void;
  onClearAll?: () => void;
}

const stepLabels: Record<string, string> = {
  'idea-input': 'Idea',
  'lane-generation': 'Lanes',
  'tradeoff-evaluation': 'Compare',
  'recommendation': 'Decide',
  'commitment-output': 'Decided',
  'slides': 'Decided',
  'spec': 'Decided',
};

const isDecided = (step: string) => step === 'commitment-output' || step === 'slides' || step === 'spec';

/** Four little segments that show how far a session got. */
function SessionProgress({ step }: { step: string }) {
  const done = isDecided(step);
  const at = done ? FLOW_STEPS.length : stepNumber(step);
  return (
    <span className="flex items-center gap-1.5" aria-hidden>
      {FLOW_STEPS.map((s, i) => (
        <span key={s.id} className={cn('h-1.5 w-7 rounded-full', i < at ? 'bg-accent' : 'bg-muted')} />
      ))}
    </span>
  );
}

function SessionSkeleton() {
  return (
    <div className="surface p-5" aria-hidden>
      <div className="skeleton h-4 w-3/4" />
      <div className="skeleton mt-3 h-3 w-1/3" />
      <div className="skeleton mt-5 h-1.5 w-32" />
    </div>
  );
}

export function SessionsListScreen({
  sessions,
  isLoading,
  onNewSession,
  onLoadSession,
  onDeleteSession,
  demo = false,
  samples = [],
  onStartSample,
  onClearAll,
}: SessionsListScreenProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12 animate-fade-in">
      <header>
        <p className="t-eyebrow mb-3">{demo ? 'Free demo · no sign-up' : 'Your workspace'}</p>
        <h1 className="t-headline">{demo ? 'Decide what to build first' : 'Your MVP decisions'}</h1>
        <p className="t-lead mt-3 max-w-xl text-muted-foreground">
          {demo
            ? 'Turn one rough idea into three possible MVPs, compare them with your own priorities, and leave with a one-page commitment.'
            : 'Every idea you scope is saved here. Pick one up where you left off, or start a fresh decision.'}
        </p>
      </header>

      {/* Primary action */}
      <button
        type="button"
        onClick={onNewSession}
        className="group mt-8 flex w-full items-center justify-between gap-4 rounded-3xl p-5 text-left text-white shadow-glow transition-transform hover:-translate-y-0.5 gradient-fill sm:p-6"
      >
        <span className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
            <Plus className="h-6 w-6" aria-hidden />
          </span>
          <span>
            <span className="block text-lg font-extrabold tracking-tight">{demo ? 'Try the demo' : 'Start New MVP Decision'}</span>
            <span className="mt-0.5 block text-sm text-white/90">{demo ? 'Type your own idea. One sentence in, a committed MVP out.' : 'One sentence in, a committed MVP out.'}</span>
          </span>
        </span>
        <ArrowRight className="hidden h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1 sm:block" aria-hidden />
      </button>

      {demo && samples.length > 0 && (
        <section className="mt-10" aria-labelledby="samples-title">
          <h2 id="samples-title" className="t-label mb-3 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Or start from an example
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {samples.map((sample) => (
              <li key={sample.id}>
                <button
                  type="button"
                  onClick={() => onStartSample?.(sample)}
                  className="surface group flex h-full w-full flex-col p-5 text-left transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-raised"
                >
                  <span aria-hidden className="text-2xl">{sample.emoji}</span>
                  <span className="mt-3 text-[15px] font-bold leading-snug text-foreground">{sample.label}</span>
                  <span className="mt-1.5 flex-1 text-sm text-muted-foreground">{sample.blurb}</span>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent-text">
                    Use this example
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* While there is nothing saved yet, the demo landing is the examples above; the empty state is for signed-in use. */}
      {(!demo || isLoading || sessions.length > 0) && (
      <section className="mt-12" aria-labelledby="recent-title">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="recent-title" className="t-title">Recent sessions</h2>
          {!isLoading && sessions.length > 0 && <span className="t-small text-muted-foreground">{sessions.length} saved</span>}
        </div>

        {isLoading ? (
          <div className="space-y-3" role="status" aria-label="Loading your sessions">
            <SessionSkeleton />
            <SessionSkeleton />
            <SessionSkeleton />
            <span className="sr-only">Loading your sessions</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="surface flex flex-col items-center px-6 py-10 text-center">
            <EmptyStackArt className="max-w-[13rem]" />
            <h3 className="t-title mt-4">No decisions yet</h3>
            <p className="t-body mt-1.5 max-w-sm text-muted-foreground">
              Start with one rough sentence about your idea. We&apos;ll help you find the strongest place to begin.
            </p>
            <Button onClick={onNewSession} className="mt-5" size="lg">
              <Plus aria-hidden /> Start your first decision
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {sessions.map((session) => {
              const decided = isDecided(session.current_step);
              return (
                <li key={session.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onLoadSession(session)}
                    className="surface block w-full p-5 pr-16 text-left transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-raised sm:pr-24"
                  >
                    <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground">{session.idea}</span>
                    <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" aria-hidden />
                        {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                          decided ? 'bg-success/15 text-success-text' : 'bg-accent/12 text-accent-text'
                        )}
                      >
                        {decided && <Check className="h-3 w-3" aria-hidden />}
                        {stepLabels[session.current_step] || session.current_step}
                      </span>
                      <SessionProgress step={session.current_step} />
                    </span>
                    <ChevronRight className="absolute right-5 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden />
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete session: ${session.title}`}
                    className="absolute right-2 top-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:right-12 sm:top-1/2 sm:-translate-y-1/2 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    onClick={() => onDeleteSession(session.id)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        {demo && onClearAll && sessions.length > 0 && (
          <div className="mt-6 flex justify-end">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
                  <Trash2 aria-hidden /> Clear saved work
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear everything saved in this browser?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This deletes all of your demo decisions from this browser. It can&apos;t be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep my work</AlertDialogCancel>
                  <AlertDialogAction onClick={onClearAll}>Clear it</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
