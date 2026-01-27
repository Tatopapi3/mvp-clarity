import { Button } from '@/components/ui/button';
import { Sparkles, LogOut } from 'lucide-react';

interface LandingScreenProps {
  onStart: () => void;
  onSignOut?: () => void;
}

export function LandingScreen({
  onStart,
  onSignOut
}: LandingScreenProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 animate-fade-in text-muted-foreground bg-muted relative">
      {/* Sign out button */}
      {onSignOut && (
        <div className="absolute top-4 right-4">
          <Button variant="ghost" size="sm" onClick={onSignOut}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </Button>
        </div>
      )}
      
      <div className="max-w-2xl text-center space-y-8">
        {/* Icon */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent/10 text-accent mb-4">
          <Sparkles className="w-8 h-8" />
        </div>

        {/* Title */}
        <h1 className="text-5xl md:text-6xl font-semibold text-foreground tracking-tight">
          MVP Clarity
        </h1>

        {/* Subtitle */}
        <p className="text-xl md:text-2xl text-muted-foreground font-medium">
          Let's decide what's worth building first.
        </p>

        {/* Tagline */}
        <p className="text-lg text-muted-foreground/80 max-w-md mx-auto">
          Choose your MVP lane. Commit with confidence.
        </p>

        {/* CTA */}
        <div className="pt-4">
          <Button variant="hero" onClick={onStart} className="group">
            Start the MVP decision
            <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
          </Button>
        </div>

        {/* Philosophy note */}
        <p className="text-sm text-muted-foreground/60 pt-8 max-w-sm mx-auto">
          Builders don't fail because they can't build. They fail because they can't decide what matters.
        </p>
      </div>
    </div>
  );
}