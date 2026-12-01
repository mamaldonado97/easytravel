import { useNavigate } from 'react-router';
import type { PlannerDraftRecord } from '../../../infrastructure/storage';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Button, ButtonLink, LoadingState, ScreenHeader } from '../../../shared/ui';
import { PlanImportPanel, useImportDraftStore } from '../../import';
import {
  PLANNER_STEPS,
  usePlannerDraft,
  usePlannerScreen,
  type PlannerStep,
} from '../model/usePlannerScreen';
import { PromptStep } from './PromptStep';
import { TripForm } from './TripForm';
import styles from './planner.module.css';

/** "Nuevo viaje": the trip form, the prompt for the AI and its answer, kept as a draft. */
export function PlannerScreen() {
  const draftQuery = usePlannerDraft();
  if (draftQuery.isPending) {
    return <LoadingState />;
  }
  // The planner starts from the saved draft, so it is only mounted once the draft is known.
  return <Planner initialDraft={draftQuery.data ?? undefined} />;
}

function StepHeading({ step }: { readonly step: PlannerStep }) {
  return (
    <>
      <p className={styles.stepLabel}>
        {es.planner.stepLabel(PLANNER_STEPS.indexOf(step) + 1, PLANNER_STEPS.length)}
      </p>
      <h2 className={styles.stepTitle}>{es.planner.steps[step]}</h2>
    </>
  );
}

function Planner({ initialDraft }: { readonly initialDraft: PlannerDraftRecord | undefined }) {
  const planner = usePlannerScreen(initialDraft);
  const store = useImportDraftStore();
  const navigate = useNavigate();

  async function finish(tripId: string) {
    await store.deletePlannerDraft();
    await navigate(routes.trip(tripId));
  }

  return (
    <main className={styles.page}>
      <ScreenHeader title={es.planner.title} backTo={routes.home()} />
      <StepHeading step={planner.step} />
      {planner.step === 'form' && (
        <TripForm
          values={planner.form}
          errors={planner.formErrors}
          onChange={planner.changeForm}
          onSubmit={planner.submitForm}
        />
      )}
      {planner.step === 'prompt' && (
        <PromptStep
          prompt={planner.prompt}
          onContinue={() => {
            planner.goToStep('answer');
          }}
          onEditTrip={() => {
            planner.goToStep('form');
          }}
        />
      )}
      {planner.step === 'answer' && (
        <>
          <p className={styles.intro}>{es.planner.answerIntro}</p>
          <PlanImportPanel
            requestValue={planner.requestValue}
            savedAnswerText={planner.answerText}
            onCompleteAnswer={planner.keepAnswer}
            onSaved={(tripId) => void finish(tripId)}
          />
          <div className={styles.actions}>
            <Button
              variant="ghost"
              isFullWidth
              onClick={() => {
                planner.goToStep('prompt');
              }}
            >
              {es.planner.backToPrompt}
            </Button>
          </div>
        </>
      )}
      <div className={styles.actions}>
        <Button variant="danger" iconName="trash" onClick={() => void planner.discardDraft()}>
          {es.planner.discardDraft}
        </Button>
        <ButtonLink to={routes.importTrip()} variant="ghost">
          {es.planner.legacyImport}
        </ButtonLink>
      </div>
    </main>
  );
}
