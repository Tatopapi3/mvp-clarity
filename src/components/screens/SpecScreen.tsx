import { Fragment, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Download, Check, FileText } from 'lucide-react';
import { ScreenFrame } from '@/components/layout/ScreenFrame';

interface SpecScreenProps {
  spec: string;
  onBack: () => void;
  /** Home now lives in the app header (the brand); kept so existing callers still type-check. */
  onHome?: () => void;
}

/** Turns the generated markdown into real headings, paragraphs and (grouped) lists. */
function renderSpec(spec: string): ReactNode[] {
  const out: ReactNode[] = [];
  const lines = spec.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('# ')) {
      out.push(<h2 key={i} className="t-headline mb-4 mt-2 first:mt-0">{line.replace('# ', '')}</h2>);
      i++;
    } else if (line.startsWith('## ')) {
      out.push(<h3 key={i} className="t-label !text-accent-text mb-2 mt-8">{line.replace('## ', '')}</h3>);
      i++;
    } else if (line.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith('- ')) items.push(lines[i++].replace('- ', ''));
      out.push(
        <ul key={`ul-${i}`} className="mb-2 space-y-2">
          {items.map((t, n) => (
            <li key={n} className="flex items-start gap-3 text-[15px] leading-relaxed text-foreground/85">
              <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              {t}
            </li>
          ))}
        </ul>
      );
    } else if (/^\d+\./.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\./.test(lines[i])) items.push(lines[i++].replace(/^\d+\.\s*/, ''));
      out.push(
        <ol key={`ol-${i}`} className="mb-2 space-y-2">
          {items.map((t, n) => (
            <li key={n} className="flex items-start gap-3 text-[15px] leading-relaxed text-foreground/85">
              <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/12 text-xs font-bold text-accent-text">{n + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      );
    } else if (line.trim() === '') {
      i++;
    } else {
      out.push(<p key={i} className="mb-2 text-[15px] leading-relaxed text-muted-foreground">{line}</p>);
      i++;
    }
  }
  return out;
}

export function SpecScreen({ spec, onBack }: SpecScreenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(spec);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([spec], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mvp-specification.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ScreenFrame
      onBack={onBack}
      backLabel="Back to summary"
      eyebrow="Share it"
      title="Shareable MVP Spec"
      lead="A clean, one-page specification ready to share."
      width="lg"
    >
      <article className="surface-raised overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-sunken/70 px-5 py-3 sm:px-8">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <FileText className="h-4 w-4" aria-hidden /> mvp-specification.md
          </span>
          <span className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={handleCopy} aria-label={copied ? 'Copied' : 'Copy to clipboard'}>
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              <span className="hidden sm:inline">{copied ? 'Copied!' : 'Copy'}</span>
            </Button>
          </span>
        </div>
        <div className="px-5 py-8 sm:px-10 sm:py-10">
          <Fragment>{renderSpec(spec)}</Fragment>
        </div>
      </article>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button variant="outline" onClick={handleCopy}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? 'Copied!' : 'Copy to clipboard'}
        </Button>
        <Button variant="default" onClick={handleDownload}>
          <Download aria-hidden />
          Download as Markdown
        </Button>
      </div>
    </ScreenFrame>
  );
}
