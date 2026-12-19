import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  text?: string;
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

export function LoadingSpinner({ size = 'md', className, text }: LoadingSpinnerProps) {
  return (
    <div role="status" className={cn('inline-flex items-center gap-2', className)}>
      <Loader2 aria-hidden className={cn('animate-spin text-accent-text', sizeClasses[size])} />
      {text ? <span className="text-muted-foreground">{text}</span> : <span className="sr-only">Loading</span>}
    </div>
  );
}

interface LoadingOverlayProps {
  text?: string;
}

/** Shown while the AI works. A live region, so screen readers hear what is happening. */
export function LoadingOverlay({ text = 'Generating...' }: LoadingOverlayProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-md animate-fade-in">
      <div role="status" aria-live="polite" aria-busy="true" className="surface-raised w-full max-w-sm p-8 text-center animate-scale-in">
        <div className="relative mx-auto h-14 w-14" aria-hidden>
          <span className="absolute inset-0 rounded-full border-4 border-muted" />
          <span className="absolute inset-0 rounded-full border-4 border-transparent border-t-accent border-r-accent/60 animate-spin motion-reduce:hidden" />
          <span className="absolute inset-3 rounded-full gradient-fill animate-pulse-soft" />
        </div>
        <p className="mt-5 text-base font-bold text-foreground">{text}</p>
        <p className="mt-1 text-sm text-muted-foreground">This may take a moment</p>
        <div className="mt-6 space-y-2" aria-hidden>
          <div className="skeleton h-2.5 w-full" />
          <div className="skeleton mx-auto h-2.5 w-4/5" />
          <div className="skeleton mx-auto h-2.5 w-3/5" />
        </div>
      </div>
    </div>
  );
}
