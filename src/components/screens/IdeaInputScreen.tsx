import { useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { ScreenFrame } from '@/components/layout/ScreenFrame';

interface IdeaInputScreenProps {
  onContinue: (idea: string) => void;
  onBack: () => void;
  /** Home now lives in the app header (the brand); kept so existing callers still type-check. */
  onHome?: () => void;
  initialIdea?: string;
  isLoading?: boolean;
  /** Example ideas shown under the box. Defaults to the signed-in app's examples. */
  examples?: string[];
  /** Back link text. */
  backLabel?: string;
}

const EXAMPLES = [
  'A tool that helps first-time founders cut their feature list down to what to build first',
  'An app that turns meeting notes into a weekly investor update',
  'A marketplace matching retired tradespeople with apprentices for weekend mentoring',
];

const MAX = 280;

export function IdeaInputScreen({ onContinue, onBack, initialIdea = '', isLoading = false, examples = EXAMPLES, backLabel = 'Back to sessions' }: IdeaInputScreenProps) {
  const [idea, setIdea] = useState(initialIdea);

  const handleSubmit = () => {
    if (idea.trim()) {
      onContinue(idea.trim());
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay text="Generating MVP lanes..." />}
      <ScreenFrame
        step={1}
        onBack={onBack}
        backLabel={backLabel}
        eyebrow="Step 1 · Your idea"
        title={
          <>
            In one sentence, what is the idea you&apos;re trying to turn into an <span className="gradient-text">MVP</span>?
          </>
        }
        lead="Keep it rough. We'll refine direction, not details."
        width="lg"
      >
        <div className="surface-raised p-4 sm:p-6">
          <label htmlFor="idea" className="sr-only">Your idea in one sentence</label>
          <Textarea
            id="idea"
            value={idea}
            maxLength={MAX}
            onChange={(e) => setIdea(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleSubmit();
            }}
            placeholder="e.g., A tool that helps founders decide what to build first..."
            className="min-h-[132px] resize-none border-0 bg-transparent p-2 text-lg leading-relaxed shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-xl"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="t-small text-muted-foreground tabular" aria-live="polite">
              {idea.length}/{MAX}
              <span className="hidden sm:inline"> · Press Ctrl or ⌘ + Enter to continue</span>
            </p>
            <Button variant="hero" onClick={handleSubmit} disabled={!idea.trim() || isLoading} className="w-full !px-6 !py-5 sm:w-auto">
              Continue
              <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>

        <section className="mt-8" aria-labelledby="examples-title">
          <h2 id="examples-title" className="t-label mb-3 flex items-center gap-2">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden /> Need a spark? Try one
          </h2>
          <ul className="flex flex-col gap-2">
            {examples.map((ex) => (
              <li key={ex}>
                <button
                  type="button"
                  onClick={() => setIdea(ex)}
                  className="w-full rounded-xl border border-border bg-surface/70 px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:border-accent/40 hover:bg-surface hover:text-foreground"
                >
                  {ex}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </ScreenFrame>
    </>
  );
}
