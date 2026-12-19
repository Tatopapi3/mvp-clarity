import { cn } from "@/lib/utils";

/**
 * Three lanes, one chosen: the idea of the whole product in a single picture. Pure SVG so it themes
 * with the design tokens and costs no network request.
 */
export function LanesArt({ className, animated = true }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 360 240" className={cn("w-full", className)} role="img" aria-label="Three possible MVP lanes with one highlighted as the pick">
      <defs>
        <linearGradient id="la-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="hsl(256 80% 58%)" />
          <stop offset=".55" stopColor="hsl(218 90% 56%)" />
          <stop offset="1" stopColor="hsl(188 82% 44%)" />
        </linearGradient>
        <radialGradient id="la-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="hsl(256 90% 65% / .35)" />
          <stop offset="1" stopColor="hsl(256 90% 65% / 0)" />
        </radialGradient>
      </defs>
      <ellipse cx="180" cy="128" rx="150" ry="104" fill="url(#la-glow)" />
      {/* left lane */}
      <g className={animated ? "animate-float-y" : undefined} style={{ animationDelay: "-1.2s" }}>
        <rect x="28" y="58" width="96" height="136" rx="16" fill="hsl(var(--surface))" stroke="hsl(var(--border))" strokeWidth="2" />
        <rect x="42" y="76" width="44" height="8" rx="4" fill="hsl(var(--border))" />
        <rect x="42" y="96" width="68" height="6" rx="3" fill="hsl(var(--muted))" />
        <rect x="42" y="110" width="58" height="6" rx="3" fill="hsl(var(--muted))" />
        <rect x="42" y="158" width="68" height="20" rx="10" fill="hsl(var(--muted))" />
      </g>
      {/* right lane */}
      <g className={animated ? "animate-float-y" : undefined} style={{ animationDelay: "-2.6s" }}>
        <rect x="236" y="58" width="96" height="136" rx="16" fill="hsl(var(--surface))" stroke="hsl(var(--border))" strokeWidth="2" />
        <rect x="250" y="76" width="44" height="8" rx="4" fill="hsl(var(--border))" />
        <rect x="250" y="96" width="68" height="6" rx="3" fill="hsl(var(--muted))" />
        <rect x="250" y="110" width="52" height="6" rx="3" fill="hsl(var(--muted))" />
        <rect x="250" y="158" width="68" height="20" rx="10" fill="hsl(var(--muted))" />
      </g>
      {/* chosen lane */}
      <g className={animated ? "animate-float-y" : undefined}>
        <rect x="124" y="30" width="112" height="168" rx="20" fill="hsl(var(--surface))" stroke="url(#la-g)" strokeWidth="3" />
        <rect x="140" y="50" width="52" height="9" rx="4.5" fill="url(#la-g)" />
        <rect x="140" y="72" width="80" height="7" rx="3.5" fill="hsl(var(--muted))" />
        <rect x="140" y="88" width="66" height="7" rx="3.5" fill="hsl(var(--muted))" />
        <rect x="140" y="104" width="74" height="7" rx="3.5" fill="hsl(var(--muted))" />
        <rect x="140" y="156" width="80" height="26" rx="13" fill="url(#la-g)" />
        <path d="M168 169l6 6 12-12" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* sparkles */}
      <g fill="hsl(var(--accent))" opacity=".9">
        <path d="M300 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
        <path d="M58 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" opacity=".7" />
        <circle cx="318" cy="210" r="3" opacity=".5" />
        <circle cx="38" cy="214" r="2.5" opacity=".5" />
      </g>
    </svg>
  );
}

/** A friendlier empty state for "no saved sessions yet". */
export function EmptyStackArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={cn("w-full", className)} role="img" aria-label="An empty stack of cards">
      <defs>
        <linearGradient id="es-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="hsl(256 80% 58%)" />
          <stop offset="1" stopColor="hsl(188 82% 44%)" />
        </linearGradient>
      </defs>
      <rect x="34" y="40" width="132" height="76" rx="14" fill="hsl(var(--muted))" opacity=".6" transform="rotate(-6 100 78)" />
      <rect x="30" y="34" width="140" height="76" rx="14" fill="hsl(var(--surface))" stroke="hsl(var(--border))" strokeWidth="2" strokeDasharray="5 5" />
      <rect x="48" y="52" width="56" height="8" rx="4" fill="hsl(var(--border))" />
      <rect x="48" y="70" width="96" height="6" rx="3" fill="hsl(var(--muted))" />
      <rect x="48" y="84" width="72" height="6" rx="3" fill="hsl(var(--muted))" />
      <circle cx="160" cy="34" r="17" fill="url(#es-g)" />
      <path d="M160 26v16M152 34h16" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
