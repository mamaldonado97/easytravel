import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getLocalDateTimeInZone, type IsoDate } from '../../../domain/schedule';
import type { PlannerDraftRecord } from '../../../infrastructure/storage';
import { serializeTripRequest, toTripRequest, tripRequestSchema } from '../../../schema';
import { useImportDraftStore } from '../../import';
import { buildTripPrompt } from './prompt/buildTripPrompt';
import {
  createEmptyTripForm,
  readTripFormValues,
  validateTripForm,
  type TripFormErrors,
  type TripFormValues,
} from './tripForm';

export const PLANNER_STEPS = ['form', 'prompt', 'answer'] as const;
export type PlannerStep = (typeof PLANNER_STEPS)[number];

interface PlannerState {
  readonly step: PlannerStep;
  readonly form: TripFormValues;
  /** The form as saved with the trip, fixed when the prompt was prepared. */
  readonly requestValue: unknown;
  readonly answerText: string;
}

const PLANNER_DRAFT_QUERY_KEY = ['plannerDraft'] as const;

function isPlannerStep(step: string): step is PlannerStep {
  return PLANNER_STEPS.some((plannerStep) => plannerStep === step);
}

function readPlannerState(draft: PlannerDraftRecord | undefined): PlannerState {
  if (draft === undefined) {
    return { step: 'form', form: createEmptyTripForm(), requestValue: undefined, answerText: '' };
  }
  const hasRequest = tripRequestSchema.safeParse(draft.request).success;
  const step = isPlannerStep(draft.step) && hasRequest ? draft.step : 'form';
  return {
    step,
    form: readTripFormValues(draft.form),
    requestValue: hasRequest ? draft.request : undefined,
    answerText: draft.answerText,
  };
}

/** Today in the traveller's own calendar: the trip's verification date. */
function getToday(): IsoDate {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return getLocalDateTimeInZone(new Date(), timeZone).date;
}

function buildPrompt(requestValue: unknown): string {
  const request = tripRequestSchema.safeParse(requestValue);
  return request.success ? buildTripPrompt(toTripRequest(request.data)) : '';
}

/** The planner draft saved on this device, loaded once before the planner starts. */
export function usePlannerDraft() {
  const store = useImportDraftStore();
  return useQuery({
    queryKey: PLANNER_DRAFT_QUERY_KEY,
    queryFn: async () => (await store.loadPlannerDraft()) ?? null,
    // The planner keeps its own state once started; a refetch must not reset it.
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * The three steps of planning a trip: the form, the prompt made from it and
 * the AI's answer. Every change is kept as a draft on this device.
 */
export function usePlannerScreen(initialDraft: PlannerDraftRecord | undefined) {
  const store = useImportDraftStore();
  const [state, setState] = useState(() => readPlannerState(initialDraft));
  const [formErrors, setFormErrors] = useState<TripFormErrors>({});
  const prompt = useMemo(() => buildPrompt(state.requestValue), [state.requestValue]);

  useEffect(() => {
    void store.savePlannerDraft({
      step: state.step,
      form: state.form,
      request: state.requestValue,
      answerText: state.answerText,
    });
  }, [store, state]);

  function changeForm(changes: Partial<TripFormValues>) {
    setState((current) => ({ ...current, form: { ...current.form, ...changes } }));
  }

  function submitForm(): boolean {
    const result = validateTripForm(state.form, getToday());
    if (!result.ok) {
      setFormErrors(result.error);
      return false;
    }
    setFormErrors({});
    setState((current) => ({
      ...current,
      step: 'prompt',
      requestValue: serializeTripRequest(result.value),
    }));
    return true;
  }

  const keepAnswer = useCallback((answerText: string) => {
    setState((current) => ({ ...current, answerText }));
  }, []);

  function goToStep(step: PlannerStep) {
    setState((current) => ({ ...current, step }));
  }

  async function discardDraft() {
    await store.deletePlannerDraft();
    setFormErrors({});
    setState(readPlannerState(undefined));
  }

  return {
    ...state,
    formErrors,
    prompt,
    changeForm,
    submitForm,
    keepAnswer,
    goToStep,
    discardDraft,
  };
}
