import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";

interface AppShellProps {
  children: ReactNode;
  /** Brand click: back to the sessions list. */
  onHome?: () => void;
  onSignOut?: () => void;
  userLabel?: string;
}

/** Persistent header (brand, theme, sign out), a skip link, and the main landmark every signed-in screen sits in. */
export function AppShell({ children, onHome, onSignOut, userLabel }: AppShellProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          {onHome ? (
            <button type="button" onClick={onHome} aria-label="MVP Clarity home" className="rounded-xl transition-opacity hover:opacity-80">
              <Brand />
            </button>
          ) : (
            <Brand />
          )}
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
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </div>
  );
}
