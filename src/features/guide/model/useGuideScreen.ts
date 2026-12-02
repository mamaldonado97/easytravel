import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Trip } from '../../../domain/trip';
import type { GuideDraftRecord } from '../../../infrastructure/storage';
import { useImportDraftStore } from '../../import';
import { buildGuidePrompt, listGuidedPlaces } from './buildGuidePrompt';

export const GUIDE_STEPS = ['prompt', 'answer'] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];

function isGuideStep(step: string): step is GuideStep {
  return GUIDE_STEPS.some((guideStep) => guideStep === step);
}

/** The guide draft of a trip saved on this device, loaded once before the screen starts. */
export function useGuideDraft(tripId: string) {
  const store = useImportDraftStore();
  return useQuery({
    queryKey: ['guideDraft', tripId],
    queryFn: async () => (await store.loadGuideDraft(tripId)) ?? null,
    // The screen keeps its own state once started; a refetch must not reset it.
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * The two steps of adding a guide to a trip: the prompt and the AI's answer.
 * The step and the pasted answer are kept as a draft on this device.
 */
export function useGuideScreen(params: {
  readonly tripId: string;
  readonly trip: Trip;
  readonly initialDraft: GuideDraftRecord | undefined;
}) {
  const { tripId, trip, initialDraft } = params;
  const store = useImportDraftStore();
  const [step, setStep] = useState<GuideStep>(() =>
    initialDraft !== undefined && isGuideStep(initialDraft.step) ? initialDraft.step : 'prompt',
  );
  const [answerText, setAnswerText] = useState(initialDraft?.answerText ?? '');
  const prompt = useMemo(() => buildGuidePrompt(trip), [trip]);
  const placeCount = useMemo(() => listGuidedPlaces(trip).length, [trip]);

  useEffect(() => {
    void store.saveGuideDraft(tripId, { step, answerText });
  }, [store, tripId, step, answerText]);

  const keepAnswer = useCallback((text: string) => {
    setAnswerText(text);
  }, []);

  return {
    step,
    goToStep: setStep,
    prompt,
    placeCount,
    answerText,
    keepAnswer,
    discardDraft: () => store.deleteGuideDraft(tripId),
  };
}
