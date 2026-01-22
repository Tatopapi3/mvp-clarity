import { useState, useCallback } from 'react';
import { AppState, AppStep, MVPLane, LaneTradeoffs, CommitmentOutput, MVPSlide } from '@/types/mvp';
import { 
  generateMockLanes, 
  generateMockTradeoffs, 
  getRecommendedLaneId, 
  generateCommitment,
  generateSlides,
  generateSpec
} from '@/data/mockData';

import { LandingScreen } from '@/components/screens/LandingScreen';
import { IdeaInputScreen } from '@/components/screens/IdeaInputScreen';
import { LaneGenerationScreen } from '@/components/screens/LaneGenerationScreen';
import { TradeoffEvaluationScreen } from '@/components/screens/TradeoffEvaluationScreen';
import { RecommendationScreen } from '@/components/screens/RecommendationScreen';
import { CommitmentOutputScreen } from '@/components/screens/CommitmentOutputScreen';
import { SlidesScreen } from '@/components/screens/SlidesScreen';
import { SpecScreen } from '@/components/screens/SpecScreen';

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
  const [state, setState] = useState<AppState>(initialState);
  const [spec, setSpec] = useState('');

  const setStep = useCallback((step: AppStep) => {
    setState(prev => ({ ...prev, step }));
  }, []);

  // Landing -> Idea Input
  const handleStart = useCallback(() => {
    setStep('idea-input');
  }, [setStep]);

  // Idea Input -> Lane Generation
  const handleIdeaSubmit = useCallback((idea: string) => {
    const lanes = generateMockLanes(idea);
    setState(prev => ({
      ...prev,
      idea,
      lanes,
      step: 'lane-generation',
    }));
  }, []);

  // Lane Generation -> Tradeoff Evaluation
  const handleEvaluate = useCallback(() => {
    const tradeoffs = generateMockTradeoffs(state.lanes);
    const recommendedLaneId = getRecommendedLaneId(tradeoffs);
    setState(prev => ({
      ...prev,
      tradeoffs,
      recommendedLaneId,
      step: 'tradeoff-evaluation',
    }));
  }, [state.lanes]);

  // Tradeoff Evaluation -> Recommendation
  const handleRecommendation = useCallback(() => {
    setStep('recommendation');
  }, [setStep]);

  // Recommendation -> Commitment Output
  const handleCommit = useCallback((laneId: string, overrideReason?: string) => {
    const selectedLane = state.lanes.find(l => l.id === laneId);
    if (!selectedLane) return;

    const commitment = generateCommitment(selectedLane);
    const slides = generateSlides(commitment);
    
    setState(prev => ({
      ...prev,
      selectedLaneId: laneId,
      overrideReason: overrideReason || '',
      commitment,
      slides,
      step: 'commitment-output',
    }));
  }, [state.lanes]);

  // Commitment Output -> Slides
  const handleCreateSlides = useCallback(() => {
    setStep('slides');
  }, [setStep]);

  // Commitment Output -> Spec
  const handleGenerateSpec = useCallback(() => {
    if (state.commitment) {
      setSpec(generateSpec(state.commitment));
      setStep('spec');
    }
  }, [state.commitment, setStep]);

  // Reset
  const handleStartOver = useCallback(() => {
    setState(initialState);
  }, []);

  // Back navigation
  const handleBack = useCallback((toStep: AppStep) => {
    setStep(toStep);
  }, [setStep]);

  // Render current screen
  const renderScreen = () => {
    switch (state.step) {
      case 'landing':
        return <LandingScreen onStart={handleStart} />;
      
      case 'idea-input':
        return (
          <IdeaInputScreen 
            onContinue={handleIdeaSubmit}
            onBack={() => handleBack('landing')}
            initialIdea={state.idea}
          />
        );
      
      case 'lane-generation':
        return (
          <LaneGenerationScreen 
            lanes={state.lanes}
            onEvaluate={handleEvaluate}
            onBack={() => handleBack('idea-input')}
          />
        );
      
      case 'tradeoff-evaluation':
        return (
          <TradeoffEvaluationScreen 
            lanes={state.lanes}
            tradeoffs={state.tradeoffs}
            onRecommendation={handleRecommendation}
            onBack={() => handleBack('lane-generation')}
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
          />
        );
      
      case 'commitment-output':
        return state.commitment ? (
          <CommitmentOutputScreen 
            commitment={state.commitment}
            onGenerateSpec={handleGenerateSpec}
            onCreateSlides={handleCreateSlides}
            onStartOver={handleStartOver}
          />
        ) : null;
      
      case 'slides':
        return (
          <SlidesScreen 
            slides={state.slides}
            onBack={() => handleBack('commitment-output')}
          />
        );
      
      case 'spec':
        return (
          <SpecScreen 
            spec={spec}
            onBack={() => handleBack('commitment-output')}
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
