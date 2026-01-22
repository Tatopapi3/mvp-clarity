import { Button } from '@/components/ui/button';
import { MVPLane, LaneTradeoffs } from '@/types/mvp';
import { ArrowLeft, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TradeoffEvaluationScreenProps {
  lanes: MVPLane[];
  tradeoffs: LaneTradeoffs[];
  onRecommendation: () => void;
  onBack: () => void;
  onHome: () => void;
}

const criteria = [
  { key: 'userUrgency', label: 'User Urgency', description: 'How immediate is the pain?' },
  { key: 'easeOfValidation', label: 'Ease of Validation', description: 'How quickly can you test it?' },
  { key: 'scopeDiscipline', label: 'Scope Discipline', description: 'How easy to keep focused?' },
  { key: 'differentiation', label: 'Differentiation', description: 'How unique is this approach?' },
  { key: 'founderLeverage', label: 'Founder Leverage', description: 'Can you build this yourself?' },
] as const;

function RatingBadge({ level, explanation }: { level: 'low' | 'medium' | 'high'; explanation: string }) {
  return (
    <div className="group relative">
      <span
        className={cn(
          'inline-flex px-2.5 py-1 rounded-md text-xs font-medium capitalize',
          level === 'low' && 'bg-muted text-muted-foreground',
          level === 'medium' && 'bg-warning/15 text-warning-dark',
          level === 'high' && 'bg-success/15 text-success'
        )}
      >
        {level}
      </span>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-foreground text-background text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
        {explanation}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-foreground" />
      </div>
    </div>
  );
}

export function TradeoffEvaluationScreen({ lanes, tradeoffs, onRecommendation, onBack, onHome }: TradeoffEvaluationScreenProps) {
  return (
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

      <div className="flex-1 flex flex-col items-center max-w-5xl mx-auto w-full">
        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-12">
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-muted" />
        </div>

        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-4">
          Compare the tradeoffs
        </h2>

        <p className="text-muted-foreground text-center mb-12 max-w-xl">
          Hover over each rating to see the reasoning. No lane is perfect—we're finding the strongest starting point.
        </p>

        {/* Comparison table */}
        <div className="w-full overflow-x-auto mb-12">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground border-b border-border">
                  Criteria
                </th>
                {lanes.map((lane, index) => (
                  <th key={lane.id} className="text-center py-4 px-4 border-b border-border max-w-[200px]">
                    <div className="text-sm font-medium text-foreground">Lane {index + 1}</div>
                    <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{lane.targetUser}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {criteria.map((criterion) => (
                <tr key={criterion.key} className="hover:bg-muted/30 transition-colors">
                  <td className="py-4 px-4 border-b border-border">
                    <div className="font-medium text-sm text-foreground">{criterion.label}</div>
                    <div className="text-xs text-muted-foreground">{criterion.description}</div>
                  </td>
                  {tradeoffs.map((tradeoff) => {
                    const rating = tradeoff[criterion.key as keyof Omit<LaneTradeoffs, 'laneId'>];
                    return (
                      <td key={tradeoff.laneId} className="text-center py-4 px-4 border-b border-border">
                        <RatingBadge level={rating.level} explanation={rating.explanation} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* CTA */}
        <Button variant="hero" onClick={onRecommendation}>
          See recommendation
        </Button>
      </div>
    </div>
  );
}
