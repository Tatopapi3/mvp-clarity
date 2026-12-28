import type { ReactNode } from "react";
import { LogOut, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";

interface AppShellProps {
  children: ReactNode;
  /** Brand click: back to the sessions list. */
  onHome?: () => void;
  onSignOut?: () => void;
  userLabel?: string;
  /** Demo mode: shows the Demo badge and the notice banner. */
  demo?: boolean;
  /** Demo banner button: reset the current flow and go back to the start. */
  onStartOver?: () => void;
  /** Extra line in the banner, e.g. that a built-in sample answer was used. */
  demoNote?: string;
}

/** Persistent header (brand, theme, sign out), a skip link, and the main landmark every signed-in screen sits in. */
export function AppShell({ children, onHome, onSignOut, userLabel, demo = false, onStartOver, demoNote }: AppShellProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {onHome ? (
              <button type="button" onClick={onHome} aria-label="MVP Clarity home" className="rounded-xl transition-opacity hover:opacity-80">
                <Brand />
              </button>
            ) : (
              <Brand />
            )}
            {demo && (
              <span className="rounded-full border border-accent/40 bg-accent/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-accent-text">
                Demo
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            {userLabel && <span className="hidden max-w-[14rem] truncate text-xs text-muted-foreground md:inline">{userLabel}</span>}
            <ThemeToggle />
            {onSignOut && (
              <Button type="button" variant="ghost" size="sm" onClick={onSignOut} className="gap-1.5 text-muted-foreground hover:text-foreground">
                <LogOut className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">Sign out</span>
                <span className="sr-only sm:hidden">Sign out</span>
              </Button>
            )}
          </div>
        </div>
      </header>
      {demo && (
        <div role="region" aria-label="Demo notice" className="border-b border-border/70 bg-accent/10 print:hidden">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 text-sm sm:px-6">
            <p className="text-foreground/80">
              This is a demo: your work stays in this browser; AI suggestions are limited.
              {demoNote && <span className="ml-1 font-medium text-foreground"> {demoNote}</span>}
            </p>
            {onStartOver && (
              <Button type="button" variant="outline" size="sm" onClick={onStartOver} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Start over
              </Button>
            )}
          </div>
        </div>
      )}
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </div>
  );
}
