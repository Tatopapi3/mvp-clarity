import { cn } from "@/lib/utils";

const LEVELS = { low: 1, medium: 2, high: 3 } as const;
const TONE = {
  low: "bg-muted-foreground/70",
  medium: "bg-warning",
  high: "bg-success",
} as const;

/** Three pips + a word. Colour is never the only signal: the level is always written out. */
export function RatingMeter({ level, className }: { level: "low" | "medium" | "high"; className?: string }) {
  const filled = LEVELS[level];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span aria-hidden className="flex gap-0.5">
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn("h-2 w-4 rounded-full", n <= filled ? TONE[level] : "bg-border")} />
        ))}
      </span>
      <span
        className={cn(
          "text-xs font-bold capitalize",
          level === "high" && "text-success-text",
          level === "medium" && "text-warning-dark",
          level === "low" && "text-muted-foreground"
        )}
      >
        {level}
      </span>
    </span>
  );
}
