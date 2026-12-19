import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MVPSlide } from '@/types/mvp';
import { ChevronLeft, ChevronRight, Copy, Download, Check } from 'lucide-react';
import { ScreenFrame } from '@/components/layout/ScreenFrame';
import { cn } from '@/lib/utils';

interface SlidesScreenProps {
  slides: MVPSlide[];
  onBack: () => void;
  /** Home now lives in the app header (the brand); kept so existing callers still type-check. */
  onHome?: () => void;
}

export function SlidesScreen({ slides, onBack }: SlidesScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [copied, setCopied] = useState(false);

  const goToSlide = (index: number) => {
    if (index >= 0 && index < slides.length) {
      setCurrentSlide(index);
    }
  };

  // Left / right arrow keys move through the deck (unless you are typing somewhere)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (e.key === 'ArrowRight') setCurrentSlide((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setCurrentSlide((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length]);

  const asMarkdown = () =>
    slides.map(slide =>
      `# ${slide.title}\n\n${slide.content.map(c => `• ${c}`).join('\n')}`
    ).join('\n\n---\n\n');

  const handleCopyAll = () => {
    navigator.clipboard.writeText(asMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([asMarkdown()], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mvp-prototype-slides.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const slide = slides[currentSlide];
  const pct = slides.length ? ((currentSlide + 1) / slides.length) * 100 : 0;

  return (
    <ScreenFrame
      onBack={onBack}
      backLabel="Back to summary"
      eyebrow="Share it"
      title="MVP Prototype Slides"
      lead="A concise narrative to share with developers, stakeholders, or early users."
      width="xl"
    >
      <div className="mx-auto max-w-4xl" role="group" aria-roledescription="carousel" aria-label="MVP prototype slides">
        {/* progress */}
        <div className="mb-4 flex items-center gap-4">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full gradient-fill transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="t-small tabular text-muted-foreground" aria-live="polite">
            Slide {currentSlide + 1} of {slides.length}
          </p>
        </div>

        {/* the slide */}
        <div className="slide-container relative flex flex-col justify-between overflow-hidden animate-scale-in sm:min-h-[26rem]" key={currentSlide} aria-roledescription="slide" aria-label={`${currentSlide + 1} of ${slides.length}`}>
          <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 gradient-fill" />
          <div>
            <h2 className="t-headline mb-8">{slide.title}</h2>
            <ul className="space-y-4">
              {slide.content.map((item, index) => (
                <li key={index} className="flex items-start gap-3 text-lg leading-snug text-foreground/85">
                  <span aria-hidden className="mt-2.5 h-2 w-2 shrink-0 rounded-full gradient-fill" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
            <Button variant="ghost" onClick={() => goToSlide(currentSlide - 1)} disabled={currentSlide === 0}>
              <ChevronLeft aria-hidden />
              Previous
            </Button>
            <div className="flex items-center gap-1" role="tablist" aria-label="Choose a slide">
              {slides.map((s, index) => (
                <button
                  key={index}
                  type="button"
                  role="tab"
                  aria-selected={currentSlide === index}
                  aria-label={`Go to slide ${index + 1}: ${s.title}`}
                  onClick={() => goToSlide(index)}
                  className="flex h-6 w-6 items-center justify-center rounded-full"
                >
                  <span className={cn('h-2 rounded-full transition-all', currentSlide === index ? 'w-6 bg-accent' : 'w-2 bg-border hover:bg-muted-foreground/50')} />
                </button>
              ))}
            </div>
            <Button variant="ghost" onClick={() => goToSlide(currentSlide + 1)} disabled={currentSlide === slides.length - 1}>
              Next
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
        <p className="t-small mt-3 hidden text-center text-muted-foreground sm:block">Tip: use the ← and → keys to move between slides.</p>

        {/* actions */}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button variant="outline" onClick={handleCopyAll}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? 'Copied!' : 'Copy all slides'}
          </Button>
          <Button variant="default" onClick={handleDownload}>
            <Download aria-hidden />
            Download as Markdown
          </Button>
        </div>
      </div>
    </ScreenFrame>
  );
}
