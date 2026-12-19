import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Stepper } from "./Stepper";

const WIDTHS = { md: "max-w-2xl", lg: "max-w-3xl", xl: "max-w-5xl", "2xl": "max-w-6xl" } as const;

interface ScreenFrameProps {
  children: ReactNode;
  /** 1-4 shows the guided-flow stepper; omit for screens outside the flow. */
  step?: number;
  onBack?: () => void;
  backLabel?: string;
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  width?: keyof typeof WIDTHS;
  align?: "center" | "left";
  className?: string;
}

/** The layout every step of the flow shares: back link, stepper, eyebrow, one h1, lead, then content. */
export function ScreenFrame({ children, step, onBack, backLabel = "Back", eyebrow, title, lead, width = "lg", align = "center", className }: ScreenFrameProps) {
  const center = align === "center";
  return (
    <div className={cn("mx-auto w-full px-4 pb-24 pt-6 sm:px-6 sm:pt-8 animate-fade-in", WIDTHS[width], className)}>
      <div className="mb-6 flex min-h-9 items-center">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="-ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {backLabel}
          </button>
        )}
      </div>
      {step ? <Stepper current={step} className="mb-10" /> : null}
      <header className={cn("mb-10", center && "text-center")}>
        {eyebrow && <p className="t-eyebrow mb-3">{eyebrow}</p>}
        <h1 className="t-headline text-foreground">{title}</h1>
        {lead && <p className={cn("t-lead mt-3 text-muted-foreground", center && "mx-auto max-w-2xl")}>{lead}</p>}
      </header>
      {children}
    </div>
  );
}
