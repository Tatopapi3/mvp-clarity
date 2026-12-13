import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { ArrowLeft, Home } from 'lucide-react';

interface IdeaInputScreenProps {
  onContinue: (idea: string) => void;
  onBack: () => void;
  onHome: () => void;
  initialIdea?: string;
  isLoading?: boolean;
}

export function IdeaInputScreen({ onContinue, onBack, onHome, initialIdea = '', isLoading = false }: IdeaInputScreenProps) {
  const [idea, setIdea] = useState(initialIdea);

  const handleSubmit = () => {
    if (idea.trim()) {
      onContinue(idea.trim());
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay text="Generating MVP lanes..." />}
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

      <div className="flex-1 flex flex-col items-center justify-center max-w-2xl mx-auto w-full">
        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-12">
          <div className="w-8 h-1 rounded-full bg-accent" />
          <div className="w-8 h-1 rounded-full bg-muted" />
          <div className="w-8 h-1 rounded-full bg-muted" />
          <div className="w-8 h-1 rounded-full bg-muted" />
        </div>

        {/* Question */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-4">
          In one sentence, what is the idea you're trying to turn into an <span className="gradient-text">MVP</span>?
        </h2>

        {/* Helper text */}
        <p className="text-muted-foreground text-center mb-8">
          Keep it rough. We'll refine direction, not details.
        </p>

        {/* Input */}
        <div className="w-full space-y-6">
          <Textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="e.g., A tool that helps founders decide what to build first..."
            className="min-h-[120px] text-lg resize-none bg-card border-border focus:border-accent transition-colors"
          />

          <Button
            variant="hero"
            onClick={handleSubmit}
            disabled={!idea.trim() || isLoading}
            className="w-full"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
    </>
  );
}
