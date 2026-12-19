import type { ReactNode } from "react";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanesArt } from "@/components/visual/Illustrations";
import { Check } from "lucide-react";

const POINTS = [
  "Describe your idea in one sentence",
  "Compare three focused MVP lanes, scored on five criteria",
  "Commit to one, with a spec and slides to share",
];

/** Two-column sign-in layout: what the product does on the left, the form on the right. Stacks on phones. */
export function AuthLayout({ children, showPitch = true }: { children: ReactNode; showPitch?: boolean }) {
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground">
        Skip to content
      </a>
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6">
        <header className="flex items-center justify-between">
          <Brand />
          <ThemeToggle />
        </header>

        <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1.05fr_minmax(0,26rem)] lg:gap-16 lg:py-12">
          {showPitch && (
            <section aria-label="About MVP Clarity" className="order-2 lg:order-1">
              <p className="t-eyebrow mb-4">For first-time founders</p>
              <h1 className="t-display text-foreground">
                Decide what&apos;s worth building <span className="gradient-text">first.</span>
              </h1>
              <p className="t-lead mt-5 max-w-xl text-muted-foreground">
                Stop brainstorming endlessly. MVP Clarity turns a rough idea into three focused lanes, shows the tradeoffs honestly, and helps you commit to one.
              </p>
              <ul className="mt-7 space-y-3">
                {POINTS.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-[15px] text-foreground">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-text">
                      <Check className="h-3 w-3" aria-hidden />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
              <LanesArt className="mt-8 hidden max-w-md lg:block" />
            </section>
          )}
          <main id="main" tabIndex={-1} className={showPitch ? "order-1 outline-none lg:order-2" : "mx-auto w-full max-w-md outline-none lg:col-span-2"}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
