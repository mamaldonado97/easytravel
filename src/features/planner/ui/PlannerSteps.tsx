import { es } from '../../../shared/i18n';
import { PLANNER_STEPS, type PlannerStep } from '../model/usePlannerScreen';
import styles from './PlannerSteps.module.css';

interface PlannerStepsProps {
  readonly currentStep: PlannerStep;
  readonly canOpenStep: (step: PlannerStep) => boolean;
  readonly onOpenStep: (step: PlannerStep) => void;
}

function StepMark({ step }: { readonly step: PlannerStep }) {
  return (
    <>
      <span className={styles.number} aria-hidden="true">
        {PLANNER_STEPS.indexOf(step) + 1}
      </span>
      <span className={styles.label}>{es.planner.stepShortLabels[step]}</span>
    </>
  );
}

/** The three steps in one row; those already reached can be opened, the answer included. */
export function PlannerSteps({ currentStep, canOpenStep, onOpenStep }: PlannerStepsProps) {
  return (
    <nav aria-label={es.planner.stepsLabel}>
      <ol className={styles.steps}>
        {PLANNER_STEPS.map((step) => {
          const stepName = es.planner.stepLabel(
            PLANNER_STEPS.indexOf(step) + 1,
            PLANNER_STEPS.length,
          );
          if (step === currentStep) {
            return (
              <li key={step} className={styles.step}>
                <span
                  className={`${styles.target ?? ''} ${styles.current ?? ''}`}
                  aria-current="step"
                >
                  <span className={styles.visuallyHidden}>{stepName}: </span>
                  <StepMark step={step} />
                </span>
              </li>
            );
          }
          return (
            <li key={step} className={styles.step}>
              <button
                type="button"
                className={styles.target}
                disabled={!canOpenStep(step)}
                onClick={() => {
                  onOpenStep(step);
                }}
              >
                <span className={styles.visuallyHidden}>{stepName}: </span>
                <StepMark step={step} />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
