import { Button } from '@/components/ui/button';
import { CommitmentOutput } from '@/types/mvp';
import { LoadingOverlay } from '@/components/ui/loading-spinner';
import { 
  Users, 
  AlertCircle, 
  Zap, 
  XCircle, 
  AlertTriangle, 
  ArrowRight,
  FileText,
  Presentation,
  RefreshCw,
  Check,
  Home
} from 'lucide-react';

interface CommitmentOutputScreenProps {
  commitment: CommitmentOutput;
  onGenerateSpec: () => void;
  onCreateSlides: () => void;
  onStartOver: () => void;
  onHome: () => void;
  isLoading?: boolean;
}

export function CommitmentOutputScreen({ 
  commitment, 
  onGenerateSpec, 
  onCreateSlides, 
  onStartOver,
  onHome,
  isLoading = false
}: CommitmentOutputScreenProps) {
  return (
    <>
      {isLoading && <LoadingOverlay text="Generating content..." />}
      <div className="min-h-screen flex flex-col px-6 py-12 animate-fade-in">
      {/* Home button */}
      <div className="flex justify-end mb-8">
        <button
          onClick={onHome}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <Home className="w-4 h-4 mr-2" />
          Home
        </button>
      </div>
      <div className="flex-1 flex flex-col items-center max-w-3xl mx-auto w-full">
        {/* Success indicator */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success/10 text-success mb-8">
          <Check className="w-8 h-8" />
        </div>

        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground text-center mb-2">
          Your MVP Starting Point
        </h2>

        <p className="text-muted-foreground text-center mb-12">
          You've made a decision. Now let's make it actionable.
        </p>

        {/* Commitment sections */}
        <div className="w-full space-y-6 mb-12">
          {/* Target User */}
          <div className="card-elevated p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-semibold text-foreground">Target User</h3>
            </div>
            <p className="text-muted-foreground pl-13">{commitment.targetUser}</p>
          </div>

          {/* Core Problem */}
          <div className="card-elevated p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-semibold text-foreground">Core Problem</h3>
            </div>
            <p className="text-muted-foreground pl-13">{commitment.coreProblem}</p>
          </div>

          {/* One-Action MVP */}
          <div className="card-elevated p-6 border-accent bg-accent/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
                <Zap className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-semibold text-foreground">One-Action MVP</h3>
            </div>
            <p className="text-foreground font-medium pl-13">{commitment.oneActionMVP}</p>
          </div>

          {/* What You're NOT Building */}
          <div className="card-elevated p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <XCircle className="w-5 h-5 text-destructive" />
              </div>
              <h3 className="font-semibold text-foreground">What You're NOT Building</h3>
            </div>
            <ul className="space-y-2 pl-13">
              {commitment.notBuilding.map((item, index) => (
                <li key={index} className="text-muted-foreground flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Biggest Risk */}
          <div className="card-elevated p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-warning" />
              </div>
              <h3 className="font-semibold text-foreground">Biggest Risk to Validate</h3>
            </div>
            <p className="text-muted-foreground pl-13">{commitment.biggestRisk}</p>
          </div>

          {/* Next Step */}
          <div className="card-elevated p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <ArrowRight className="w-5 h-5 text-success" />
              </div>
              <h3 className="font-semibold text-foreground">Next Concrete Step</h3>
            </div>
            <p className="text-muted-foreground pl-13">{commitment.nextStep}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="w-full space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Button variant="hero" onClick={onGenerateSpec} disabled={isLoading} className="w-full">
              <FileText className="w-4 h-4 mr-2" />
              Generate shareable MVP spec
            </Button>
            <Button variant="accent" onClick={onCreateSlides} disabled={isLoading} className="w-full">
              <Presentation className="w-4 h-4 mr-2" />
              Create MVP prototype slides
            </Button>
          </div>
          <Button variant="ghost" onClick={onStartOver} disabled={isLoading} className="w-full text-muted-foreground">
            <RefreshCw className="w-4 h-4 mr-2" />
            Start over with a new idea
          </Button>
        </div>
      </div>
    </div>
    </>
  );
}
