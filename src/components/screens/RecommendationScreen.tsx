import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MVPLane, LaneTradeoffs } from '@/types/mvp';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { ArrowLeft, Check, Star, Users, AlertCircle, Zap, Home } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DEFAULT_WEIGHTS, Weights, rankLanes } from '@/lib/scoring';

interface RecommendationScreenProps {
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  recommendedLaneId: string;
  weights?: Weights;
  onCommit: (laneId: string, overrideReason?: string) => void;
  onBack: () => void;
  onHome: () => void;
  isLoading?: boolean;
}

export function RecommendationScreen({ 
  lanes, 
  tradeoffs, 
  recommendedLaneId, 
  weights = DEFAULT_WEIGHTS,
  onCommit, 
  onBack,
  onHome,
  isLoading = false
}: RecommendationScreenProps) {
  const [selectedLaneId, setSelectedLaneId] = useState(recommendedLaneId);
  const [showOverride, setShowOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');

  const recommendedLane = lanes.find(l => l.id === recommendedLaneId);
  const recommendedIndex = lanes.findIndex(l => l.id === recommendedLaneId);
  const ranking = rankLanes(tradeoffs, weights);
  const topScore = ranking.find(r => r.laneId === recommendedLaneId);

  const handleCommit = () => {
    if (selectedLaneId !== recommendedLaneId && !overrideReason.trim()) {
      return;
    }
    onCommit(selectedLaneId, selectedLaneId !== recommendedLaneId ? overrideReason : undefined);
  };

  const handleOverride = () => {
    setShowOverride(true);
  };

  return (
    <>
      {isLoading && <LoadingOverlay text="Generating commitment..." />}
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

      <div className="flex-1 flex flex-col items-center max-w-3xl mx-auto w-full">
        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-12">
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
        </div>

        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-4">
          Our recommendation
        </h2>

        <p className="text-muted-foreground text-center mb-12 max-w-xl">
          Based on the tradeoffs, here's where we believe you should start.
        </p>

        {/* Recommended lane card */}
        {recommendedLane && (
          <div className="w-full card-elevated border-accent bg-accent/5 p-8 mb-8 animate-scale-in">
            <div className="flex items-center gap-2 mb-6">
              <Star className="w-5 h-5 text-accent" />
              <span className="text-sm font-medium text-accent">Recommended: Lane {recommendedIndex + 1}</span>
            </div>

            <div className="space-y-4 mb-6">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Target User</div>
                  <p className="text-foreground">{recommendedLane.targetUser}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Core Problem</div>
                  <p className="text-foreground">{recommendedLane.coreProblem}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Zap className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Primary Action</div>
                  <p className="text-foreground">{recommendedLane.primaryAction}</p>
                </div>
              </div>
            </div>

            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Why this lane?</strong>{' '}
                {topScore
                  ? `It has the highest weighted score across your five criteria: ${topScore.percent}% (${topScore.total} of ${topScore.max}).`
                  : 'It has the highest score across your five criteria.'}
                {ranking.length > 1 && ranking.filter(r => r.total === ranking[0].total).length > 1 && ' Two lanes tie, so we picked the earlier one: you can override below.'}
              </p>
            </div>
          </div>
        )}

        {/* Override section */}
        {!showOverride ? (
          <div className="flex flex-col sm:flex-row gap-4 w-full">
            <Button variant="hero" onClick={handleCommit} disabled={isLoading} className="flex-1">
              <Check className="w-4 h-4 mr-2" />
              Commit to this lane
            </Button>
            <Button variant="subtle" onClick={handleOverride} disabled={isLoading} className="flex-1">
              Override and choose another
            </Button>
          </div>
        ) : (
          <div className="w-full space-y-6 animate-fade-in">
            <div className="text-center">
              <h3 className="text-lg font-medium text-foreground mb-2">Choose a different lane</h3>
              <p className="text-sm text-muted-foreground">Select your preferred lane and explain your reasoning.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {lanes.map((lane, index) => (
                <button
                  key={lane.id}
                  onClick={() => setSelectedLaneId(lane.id)}
                  className={cn(
                    'card-interactive p-4 text-left',
                    selectedLaneId === lane.id && 'card-selected'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-accent">Lane {index + 1}</span>
                    {lane.id === recommendedLaneId && (
                      <Star className="w-4 h-4 text-accent" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{lane.primaryAction}</p>
                </button>
              ))}
            </div>

            {selectedLaneId !== recommendedLaneId && (
              <Textarea
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Why are you choosing this lane instead of the recommendation?"
                className="min-h-[100px]"
              />
            )}

            <div className="flex gap-4">
              <Button variant="subtle" onClick={() => setShowOverride(false)} disabled={isLoading} className="flex-1">
                Cancel
              </Button>
              <Button 
                variant="hero" 
                onClick={handleCommit} 
                disabled={(selectedLaneId !== recommendedLaneId && !overrideReason.trim()) || isLoading}
                className="flex-1"
              >
                {`Commit to Lane ${lanes.findIndex(l => l.id === selectedLaneId) + 1}`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
