import { Button } from '@/components/ui/button';
import { CommitmentOutput } from '@/types/mvp';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { ScreenFrame } from '@/components/layout/ScreenFrame';
import { buildCommitmentMarkdown, commitmentFilename } from '@/lib/commitment-export';
import { Users, AlertCircle, Zap, XCircle, AlertTriangle, ArrowRight, FileText, Presentation, RefreshCw, Check, Download, Printer } from 'lucide-react';

function downloadCommitment(commitment: CommitmentOutput, idea?: string) {
  const blob = new Blob([buildCommitmentMarkdown(commitment, idea)], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = commitmentFilename();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface CommitmentOutputScreenProps {
  commitment: CommitmentOutput;
  onGenerateSpec: () => void;
  onCreateSlides: () => void;
  onStartOver: () => void;
  /** Home now lives in the app header (the brand); kept so existing callers still type-check. */
  onHome?: () => void;
  isLoading?: boolean;
  /** The original idea, included at the top of the downloaded commitment. */
  idea?: string;
}

export function CommitmentOutputScreen({
  commitment,
  onGenerateSpec,
  onCreateSlides,
  onStartOver,
  isLoading = false,
  idea,
}: CommitmentOutputScreenProps) {
  return (
    <>
      {isLoading && <LoadingOverlay text="Generating content..." />}
      <ScreenFrame
        eyebrow="Decision made"
        title="Your MVP Starting Point"
        lead="You've made a decision. Now let's make it actionable."
        width="xl"
      >
        <div className="mx-auto max-w-3xl space-y-5">
          <p className="mx-auto -mt-4 mb-2 inline-flex w-full items-center justify-center gap-2 text-sm font-semibold text-success-text">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success/15"><Check className="h-3.5 w-3.5" aria-hidden /></span>
            Committed
          </p>

          {/* The one thing: this is the whole point of the product, so it leads. */}
          <section className="surface-tint relative overflow-hidden p-6 shadow-raised sm:p-8" aria-labelledby="one-action">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 gradient-fill" />
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl gradient-fill text-white"><Zap className="h-5 w-5" aria-hidden /></span>
              <h2 id="one-action" className="t-label !text-accent-text">One-Action MVP</h2>
            </div>
            <p className="t-headline mt-4 !text-[1.625rem] !leading-snug sm:!text-[1.875rem]">{commitment.oneActionMVP}</p>
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            <section className="surface p-6" aria-labelledby="target">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-crit-2/15 text-crit-2"><Users className="h-[18px] w-[18px]" aria-hidden /></span>
                <h2 id="target" className="text-[15px] font-bold">Target user</h2>
              </div>
              <p className="t-body text-muted-foreground">{commitment.targetUser}</p>
            </section>

            <section className="surface p-6" aria-labelledby="problem">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-crit-4/15 text-crit-4"><AlertCircle className="h-[18px] w-[18px]" aria-hidden /></span>
                <h2 id="problem" className="text-[15px] font-bold">Core problem</h2>
              </div>
              <p className="t-body text-muted-foreground">{commitment.coreProblem}</p>
            </section>
          </div>

          <section className="surface p-6" aria-labelledby="not-building">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/12 text-destructive"><XCircle className="h-[18px] w-[18px]" aria-hidden /></span>
              <h2 id="not-building" className="text-[15px] font-bold">What You&apos;re NOT Building</h2>
            </div>
            <ul className="flex flex-wrap gap-2">
              {commitment.notBuilding.map((item, index) => (
                <li key={index} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-sunken px-3.5 py-1.5 text-sm text-muted-foreground">
                  <span aria-hidden className="h-px w-3 bg-destructive/70" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            <section className="rounded-2xl border border-warning/40 bg-warning/10 p-6" aria-labelledby="risk">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/25 text-warning-dark"><AlertTriangle className="h-[18px] w-[18px]" aria-hidden /></span>
                <h2 id="risk" className="text-[15px] font-bold">Biggest Risk to Validate</h2>
              </div>
              <p className="t-body text-foreground/80">{commitment.biggestRisk}</p>
            </section>

            <section className="rounded-2xl border border-success/40 bg-success/10 p-6" aria-labelledby="next">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/25 text-success-text"><ArrowRight className="h-[18px] w-[18px]" aria-hidden /></span>
                <h2 id="next" className="text-[15px] font-bold">Next Concrete Step</h2>
              </div>
              <p className="t-body text-foreground/80">{commitment.nextStep}</p>
            </section>
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-4 print:hidden">
            <div className="grid gap-3 md:grid-cols-2">
              <Button variant="outline" size="lg" onClick={() => downloadCommitment(commitment, idea)} className="w-full rounded-2xl">
                <Download aria-hidden />
                Download my commitment
              </Button>
              <Button variant="outline" size="lg" onClick={() => window.print()} className="w-full rounded-2xl">
                <Printer aria-hidden />
                Print this page
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Button variant="hero" onClick={onGenerateSpec} disabled={isLoading} className="w-full !py-5">
                <FileText aria-hidden />
                Generate shareable MVP spec
              </Button>
              <Button variant="outline" size="xl" onClick={onCreateSlides} disabled={isLoading} className="w-full rounded-2xl">
                <Presentation aria-hidden />
                Create MVP prototype slides
              </Button>
            </div>
            <Button variant="ghost" onClick={onStartOver} disabled={isLoading} className="w-full text-muted-foreground">
              <RefreshCw aria-hidden />
              Start over with a new idea
            </Button>
          </div>
        </div>
      </ScreenFrame>
    </>
  );
}
