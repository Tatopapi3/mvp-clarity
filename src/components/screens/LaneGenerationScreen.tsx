import { Button } from '@/components/ui/button';
import { MVPLane } from '@/types/mvp';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { ArrowLeft, Users, AlertCircle, Zap, Home } from 'lucide-react';

interface LaneGenerationScreenProps {
  lanes: MVPLane[];
  onEvaluate: () => void;
  onBack: () => void;
  onHome: () => void;
  isLoading?: boolean;
}

export function LaneGenerationScreen({ lanes, onEvaluate, onBack, onHome, isLoading = false }: LaneGenerationScreenProps) {
  return (
    <>
      {isLoading && <LoadingOverlay text="Evaluating tradeoffs..." />}
      <div className="min-h-screen flex flex-col px-6 py-12 animate-fade-in">
      {/* Navigation buttons */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </button>
        <button
          onClick={onHome}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <Home className="w-4 h-4 mr-2" />
          Home
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center max-w-4xl mx-auto w-full">
        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-12">
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-muted" />
          <div className="w-8 h-1 rounded-full bg-muted" />
        </div>

        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-4">
          Here are your MVP lanes
        </h2>

        <p className="text-muted-foreground text-center mb-12 max-w-xl">
          These are different starting points, not final products. Each represents a focused way to begin.
        </p>

        {/* Lane cards */}
        <div className="grid gap-6 w-full md:grid-cols-3 mb-12">
          {lanes.map((lane, index) => (
            <div
              key={lane.id}
              className="card-elevated p-6 space-y-4 animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="text-sm font-medium text-accent">Lane {index + 1}</div>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Users className="w-4 h-4 text-muted-foreground mt-1 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Target User</div>
                    <p className="text-sm text-foreground">{lane.targetUser}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-muted-foreground mt-1 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Core Problem</div>
                    <p className="text-sm text-foreground">{lane.coreProblem}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Zap className="w-4 h-4 text-muted-foreground mt-1 flex-shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Primary Action</div>
                    <p className="text-sm text-foreground">{lane.primaryAction}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <Button variant="hero" onClick={onEvaluate} disabled={isLoading}>
          Evaluate tradeoffs
        </Button>
      </div>
    </div>
    </>
  );
}
