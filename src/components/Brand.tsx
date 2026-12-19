import { cn } from "@/lib/utils";

/** The MVP Clarity mark: a rounded gradient tile with an "M" that doubles as a funnel narrowing to one choice. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl gradient-fill shadow-glow", className)}
    >
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 23V10l10 9 10-9v13" />
      </svg>
    </span>
  );
}

export function Brand({ className, subtitle }: { className?: string; subtitle?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <BrandMark />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-extrabold tracking-tight">MVP Clarity</span>
        {subtitle && <span className="mt-1 text-[11px] font-medium text-muted-foreground">{subtitle}</span>}
      </span>
    </span>
  );
}
