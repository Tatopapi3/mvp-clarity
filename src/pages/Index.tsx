import { useState, useCallback, useEffect } from 'react';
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
import { useMVPSessions, MVPSession } from '@/hooks/use-mvp-sessions';
import { useCriterionWeights } from '@/hooks/use-criterion-weights';
import { AUTH_ENABLED, DEMO_MODE } from '@/lib/config';
import { onAiStatus } from '@/lib/ai-status';
import { SAMPLES, type SampleIdea } from '@/data/samples';

import { AuthScreen } from '@/components/screens/AuthScreen';
import { SessionsListScreen } from '@/components/screens/SessionsListScreen';
import { IdeaInputScreen } from '@/components/screens/IdeaInputScreen';
import { LaneGenerationScreen } from '@/components/screens/LaneGenerationScreen';
import { TradeoffEvaluationScreen } from '@/components/screens/TradeoffEvaluationScreen';
import { RecommendationScreen } from '@/components/screens/RecommendationScreen';
import { CommitmentOutputScreen } from '@/components/screens/CommitmentOutputScreen';
import { SlidesScreen } from '@/components/screens/SlidesScreen';
import { SpecScreen } from '@/components/screens/SpecScreen';
import { AppShell } from '@/components/layout/AppShell';
import { BrandMark } from '@/components/Brand';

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
  const { weights, setWeight, reset: resetWeights } = useCriterionWeights();
  const [state, setState] = useState<AppState>(initialState);
  const [spec, setSpec] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiNote, setAiNote] = useState('');

  // Demo: tell the visitor when a built-in sample answer was used instead of the AI.
  useEffect(() => {
    if (!DEMO_MODE) return;
    return onAiStatus((status) =>
      setAiNote(status === 'fallback' ? 'AI is limited right now, so this step shows a built-in sample analysis.' : '')
    );
  }, []);

  const {
    sessions,
    currentSessionId,
    setCurrentSessionId,
    isLoading: sessionsLoading,
    createSession,
    updateSession,
    deleteSession,
    clearSessions,
    loadSession,
    getSession,
    fetchSessions,
  } = useMVPSessions();

  // Sync state changes to database
  const syncToDatabase = useCallback(async (
    step: AppStep,
    updates: Partial<{
      lanes: MVPLane[];
      tradeoffs: LaneTradeoffs[];
      selected_lane: MVPLane;
      commitment: CommitmentOutput;
      slides: MVPSlide[];
      spec: string;
    }>
  ) => {
    if (!currentSessionId) return;
    
    await updateSession(currentSessionId, {
      current_step: step,
      ...updates,
    });
  }, [currentSessionId, updateSession]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    setState(initialState);
    setSpec('');
    setCurrentSessionId(null);
    toast.success('Signed out successfully');
  }, [signOut, setCurrentSessionId]);

  const setStep = useCallback((step: AppStep) => {
    setState(prev => ({ ...prev, step }));
  }, []);

  // Sessions List -> New Session / Idea Input
  const handleNewSession = useCallback(() => {
    setState({ ...initialState, step: 'idea-input' });
    setCurrentSessionId(null);
    setSpec('');
  }, [setCurrentSessionId]);

  // Load an existing session
  const handleLoadSession = useCallback((session: MVPSession) => {
    const sessionState = loadSession(session);
    
    setState({
      step: sessionState.currentStep === 'landing' ? 'idea-input' : sessionState.currentStep,
      idea: sessionState.idea,
      lanes: sessionState.lanes,
      tradeoffs: sessionState.tradeoffs,
      recommendedLaneId: sessionState.tradeoffs.length > 0 
        ? getRecommendedLaneId(sessionState.tradeoffs) 
        : '',
      selectedLaneId: sessionState.selectedLane?.id || '',
      overrideReason: '',
      commitment: sessionState.commitment,
      slides: sessionState.slides,
    });
    
    setSpec(sessionState.spec);
    setCurrentSessionId(session.id);
  }, [loadSession, setCurrentSessionId]);

  // Idea Input -> Lane Generation
  const handleIdeaSubmit = useCallback(async (idea: string) => {
    setIsLoading(true);
    try {
      // Create session if not exists
      let sessionId = currentSessionId;
      if (!sessionId) {
        sessionId = await createSession(idea);
        if (!sessionId) throw new Error('Failed to create session');
      } else {
        // Update existing session with new idea
        await updateSession(sessionId, { idea });
      }

      const lanes = await generateLanes(idea);
      
      setState(prev => ({
        ...prev,
        idea,
        lanes,
        step: 'lane-generation',
      }));

      await updateSession(sessionId, {
        current_step: 'lane-generation',
        lanes,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate lanes');
    } finally {
      setIsLoading(false);
    }
  }, [currentSessionId, createSession, updateSession]);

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

      await syncToDatabase('tradeoff-evaluation', { tradeoffs });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to evaluate tradeoffs');
    } finally {
      setIsLoading(false);
    }
  }, [state.idea, state.lanes, syncToDatabase]);

  // Tradeoff Evaluation -> Recommendation
  const handleRecommendation = useCallback(async () => {
    setStep('recommendation');
    await syncToDatabase('recommendation', {});
  }, [setStep, syncToDatabase]);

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

      await syncToDatabase('commitment-output', {
        selected_lane: selectedLane,
        commitment,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate commitment');
    } finally {
      setIsLoading(false);
    }
  }, [state.lanes, state.idea, syncToDatabase]);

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

      await syncToDatabase('slides', { slides });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate slides');
    } finally {
      setIsLoading(false);
    }
  }, [state.commitment, syncToDatabase]);

  // Commitment Output -> Spec
  const handleGenerateSpec = useCallback(async () => {
    if (!state.commitment) return;
    
    setIsLoading(true);
    try {
      const specContent = await generateSpec(state.commitment);
      setSpec(specContent);
      setStep('spec');

      await syncToDatabase('spec', { spec: specContent });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate spec');
    } finally {
      setIsLoading(false);
    }
  }, [state.commitment, setStep, syncToDatabase]);

  // Reset - go back to sessions list
  const handleStartOver = useCallback(() => {
    setState(initialState);
    setSpec('');
    setAiNote('');
    setCurrentSessionId(null);
  }, [setCurrentSessionId]);

  // Back navigation
  const handleBack = useCallback((toStep: AppStep) => {
    if (toStep === 'landing') {
      handleStartOver();
    } else {
      setStep(toStep);
      if (currentSessionId) {
        updateSession(currentSessionId, { current_step: toStep });
      }
    }
  }, [setStep, handleStartOver, currentSessionId, updateSession]);

  // Demo: start straight from a built-in example (no AI needed)
  const handleStartSample = (sample: SampleIdea) => {
    setAiNote('');
    setCurrentSessionId(null);
    setSpec('');
    void handleIdeaSubmit(sample.idea);
  };

  // Show loading spinner while checking auth (only when accounts are switched on)
  if (AUTH_ENABLED && authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-4">
          <BrandMark className="h-12 w-12 animate-pulse-soft" />
          <p className="text-sm font-medium text-muted-foreground">Loading MVP Clarity…</p>
        </div>
      </div>
    );
  }

  // Show auth screen if not logged in
  if (AUTH_ENABLED && (!user || !session)) {
    return <AuthScreen />;
  }

  const renderScreen = () => {
    // Show sessions list when on landing step
    if (state.step === 'landing') {
      return (
        <SessionsListScreen
          sessions={sessions}
          isLoading={sessionsLoading}
          onNewSession={handleNewSession}
          onLoadSession={handleLoadSession}
          onDeleteSession={deleteSession}
          onSignOut={handleSignOut}
          demo={DEMO_MODE}
          samples={SAMPLES}
          onStartSample={handleStartSample}
          onClearAll={clearSessions}
        />
      );
    }

    switch (state.step) {
      case 'idea-input':
        return (
          <IdeaInputScreen 
            onContinue={handleIdeaSubmit}
            onBack={() => handleBack('landing')}
            onHome={handleStartOver}
            initialIdea={state.idea}
            isLoading={isLoading}
            {...(DEMO_MODE ? { examples: SAMPLES.map((s) => s.idea), backLabel: 'Back to start' } : {})}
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
            weights={weights}
            onWeightChange={setWeight}
            onResetWeights={resetWeights}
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
            recommendedLaneId={getRecommendedLaneId(state.tradeoffs, weights)}
            weights={weights}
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
            idea={state.idea}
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
        return (
          <SessionsListScreen
            sessions={sessions}
            isLoading={sessionsLoading}
            onNewSession={handleNewSession}
            onLoadSession={handleLoadSession}
            onDeleteSession={deleteSession}
            onSignOut={handleSignOut}
            demo={DEMO_MODE}
            samples={SAMPLES}
            onStartSample={handleStartSample}
            onClearAll={clearSessions}
          />
        );
    }
  };

  return (
    <AppShell
      onHome={handleStartOver}
      onSignOut={AUTH_ENABLED ? handleSignOut : undefined}
      userLabel={AUTH_ENABLED ? user?.email ?? undefined : undefined}
      demo={DEMO_MODE}
      onStartOver={handleStartOver}
      demoNote={aiNote || undefined}
    >
      {renderScreen()}
    </AppShell>
  );
};

export default Index;
