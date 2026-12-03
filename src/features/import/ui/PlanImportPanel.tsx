import { es } from '../../../shared/i18n';
import { usePlanImport, type PlanImportOptions } from '../model/v4/usePlanImport';
import { AnswerCheckPanel, type CorrectionGuidance } from './AnswerCheckPanel';
import { SaveTripActions } from './SaveTripActions';
import styles from './import.module.css';

interface PlanImportPanelProps extends PlanImportOptions {
  readonly onSaved: (tripId: string) => void;
  readonly onCancel: () => void;
}

const PLAN_CORRECTION_GUIDANCE: CorrectionGuidance = {
  label: es.importScreen.planCorrectionLabel,
  hint: es.importScreen.planCorrectionHint,
  placeholder: es.importScreen.planCorrectionPlaceholder,
};

function describeStatus(planImport: ReturnType<typeof usePlanImport>): string | undefined {
  if (planImport.isValidating) {
    return es.importScreen.validating;
  }
  return planImport.appliedKeys.length > 0
    ? es.importScreen.correctionApplied(planImport.appliedKeys)
    : undefined;
}

/** Paste the AI's plan, see it validated, ask the AI for corrections and save the trip. */
export function PlanImportPanel({ onSaved, onCancel, ...options }: PlanImportPanelProps) {
  const planImport = usePlanImport(options);
  const { report } = planImport;
  // A correction is applied as soon as it is pasted; one left as it is had no answer to go to.
  const correctionNotice = report?.kind === 'correction' && (
    <div className={styles.notice} role="status">
      <p>{es.importScreen.noAnswerForCorrection}</p>
    </div>
  );
  return (
    <AnswerCheckPanel
      text={planImport.text}
      onTextChange={planImport.changeText}
      onClear={planImport.clearText}
      placeholder={es.importScreen.planPlaceholder}
      correctionGuidance={PLAN_CORRECTION_GUIDANCE}
      statusMessage={describeStatus(planImport)}
      report={report}
      correctionMessage={planImport.correctionMessage}
      notice={correctionNotice}
      saveAction={
        <SaveTripActions
          sourceText={planImport.sourceText ?? ''}
          canSave={planImport.sourceText !== undefined}
          onSaved={onSaved}
        />
      }
      onCancel={onCancel}
    />
  );
}
