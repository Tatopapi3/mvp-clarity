import { useState, useCallback } from 'react';
import { AppState, AppStep, MVPLane, LaneTradeoffs, CommitmentOutput, MVPSlide } from '@/types/mvp';
import { 
  generateLanes, 
  generateTradeoffs, 
  getRecommendedLaneId, 
  generateCommitment,
  generateSlides,
  generateSpec
} from '@/lib/api';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

import { AuthScreen } from '@/components/screens/AuthScreen';
import { LandingScreen } from '@/components/screens/LandingScreen';
import { IdeaInputScreen } from '@/components/screens/IdeaInputScreen';
import { LaneGenerationScreen } from '@/components/screens/LaneGenerationScreen';
import { TradeoffEvaluationScreen } from '@/components/screens/TradeoffEvaluationScreen';
import { RecommendationScreen } from '@/components/screens/RecommendationScreen';
import { CommitmentOutputScreen } from '@/components/screens/CommitmentOutputScreen';
import { SlidesScreen } from '@/components/screens/SlidesScreen';
import { SpecScreen } from '@/components/screens/SpecScreen';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

const initialState: AppState = {
  step: 'landing',
  idea: '',
  lanes: [],
  tradeoffs: [],
  recommendedLaneId: '',
  selectedLaneId: '',
  overrideReason: '',
  commitment: null,
  slides: [],
};

const Index = () => {
  const { user, session, loading: authLoading, signOut } = useAuth();
  const [state, setState] = useState<AppState>(initialState);
  const [spec, setSpec] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSignOut = useCallback(async () => {
    await signOut();
    setState(initialState);
    setSpec('');
    toast.success('Signed out successfully');
  }, [signOut]);

  const setStep = useCallback((step: AppStep) => {
    setState(prev => ({ ...prev, step }));
  }, []);

  // Landing -> Idea Input
  const handleStart = useCallback(() => {
    setStep('idea-input');
  }, [setStep]);

  // Idea Input -> Lane Generation
  const handleIdeaSubmit = useCallback(async (idea: string) => {
    setIsLoading(true);
    try {
      const lanes = await generateLanes(idea);
      setState(prev => ({
        ...prev,
        idea,
        lanes,
        step: 'lane-generation',
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate lanes');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Lane Generation -> Tradeoff Evaluation
  const handleEvaluate = useCallback(async () => {
    setIsLoading(true);
    try {
      const tradeoffs = await generateTradeoffs(state.idea, state.lanes);
      const recommendedLaneId = getRecommendedLaneId(tradeoffs);
      setState(prev => ({
        ...prev,
        tradeoffs,
        recommendedLaneId,
        step: 'tradeoff-evaluation',
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to evaluate tradeoffs');
    } finally {
      setIsLoading(false);
    }
  }, [state.idea, state.lanes]);

  // Tradeoff Evaluation -> Recommendation
  const handleRecommendation = useCallback(() => {
    setStep('recommendation');
  }, [setStep]);

  // Recommendation -> Commitment Output
  const handleCommit = useCallback(async (laneId: string, overrideReason?: string) => {
    const selectedLane = state.lanes.find(l => l.id === laneId);
    if (!selectedLane) return;

    setIsLoading(true);
    try {
      const commitment = await generateCommitment(state.idea, selectedLane);
      
      setState(prev => ({
        ...prev,
        selectedLaneId: laneId,
        overrideReason: overrideReason || '',
        commitment,
        step: 'commitment-output',
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate commitment');
    } finally {
      setIsLoading(false);
    }
  }, [state.lanes, state.idea]);

  // Commitment Output -> Slides
  const handleCreateSlides = useCallback(async () => {
    if (!state.commitment) return;
    
    setIsLoading(true);
    try {
      const slides = await generateSlides(state.commitment);
      setState(prev => ({
        ...prev,
        slides,
        step: 'slides',
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate slides');
    } finally {
      setIsLoading(false);
    }
  }, [state.commitment]);

  // Commitment Output -> Spec
  const handleGenerateSpec = useCallback(async () => {
    if (!state.commitment) return;
    
    setIsLoading(true);
    try {
      const specContent = await generateSpec(state.commitment);
      setSpec(specContent);
      setStep('spec');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate spec');
    } finally {
      setIsLoading(false);
    }
  }, [state.commitment, setStep]);

  // Reset
  const handleStartOver = useCallback(() => {
    setState(initialState);
    setSpec('');
  }, []);

  // Back navigation
  const handleBack = useCallback((toStep: AppStep) => {
    setStep(toStep);
  }, [setStep]);

  // Render current screen
  // Show loading spinner while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Show auth screen if not logged in
  if (!user || !session) {
    return <AuthScreen />;
  }

  const renderScreen = () => {
    switch (state.step) {
      case 'landing':
        return <LandingScreen onStart={handleStart} onSignOut={handleSignOut} />;
      
      case 'idea-input':
        return (
          <IdeaInputScreen 
            onContinue={handleIdeaSubmit}
            onBack={() => handleBack('landing')}
            onHome={handleStartOver}
            initialIdea={state.idea}
            isLoading={isLoading}
          />
        );
      
      case 'lane-generation':
        return (
          <LaneGenerationScreen 
            lanes={state.lanes}
            onEvaluate={handleEvaluate}
            onBack={() => handleBack('idea-input')}
            onHome={handleStartOver}
            isLoading={isLoading}
          />
        );
      
      case 'tradeoff-evaluation':
        return (
          <TradeoffEvaluationScreen 
            lanes={state.lanes}
            tradeoffs={state.tradeoffs}
            onRecommendation={handleRecommendation}
            onBack={() => handleBack('lane-generation')}
            onHome={handleStartOver}
          />
        );
      
      case 'recommendation':
        return (
          <RecommendationScreen 
            lanes={state.lanes}
            tradeoffs={state.tradeoffs}
            recommendedLaneId={state.recommendedLaneId}
            onCommit={handleCommit}
            onBack={() => handleBack('tradeoff-evaluation')}
            onHome={handleStartOver}
            isLoading={isLoading}
          />
        );
      
      case 'commitment-output':
        return state.commitment ? (
          <CommitmentOutputScreen 
            commitment={state.commitment}
            onGenerateSpec={handleGenerateSpec}
            onCreateSlides={handleCreateSlides}
            onStartOver={handleStartOver}
            onHome={handleStartOver}
            isLoading={isLoading}
          />
        ) : null;
      
      case 'slides':
        return (
          <SlidesScreen 
            slides={state.slides}
            onBack={() => handleBack('commitment-output')}
            onHome={handleStartOver}
          />
        );
      
      case 'spec':
        return (
          <SpecScreen 
            spec={spec}
            onBack={() => handleBack('commitment-output')}
            onHome={handleStartOver}
          />
        );
      
      default:
        return <LandingScreen onStart={handleStart} />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {renderScreen()}
    </div>
  );
};

export default Index;
