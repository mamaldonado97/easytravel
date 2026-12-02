import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import { usePlanImport, type PlanImportOptions } from '../model/v4/usePlanImport';
import { AnswerCheckPanel } from './AnswerCheckPanel';
import { SaveTripActions } from './SaveTripActions';
import styles from './import.module.css';

interface PlanImportPanelProps extends PlanImportOptions {
  readonly onSaved: (tripId: string) => void;
  readonly onCancel: () => void;
}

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
  const hasErrors = report?.issues.some((issue) => issue.severity === 'error') === true;
  const correctionNotice = report?.kind === 'correction' && (
    <div className={styles.notice} role="status">
      <p>
        {planImport.hasSavedAnswer
          ? es.importScreen.planCorrectionDetected
          : es.importScreen.noAnswerForCorrection}
      </p>
      {planImport.hasSavedAnswer && (
        <Button onClick={planImport.applyCorrection} disabled={hasErrors}>
          {es.importScreen.planCorrectionApplied}
        </Button>
      )}
    </div>
  );
  return (
    <AnswerCheckPanel
      text={planImport.text}
      onTextChange={planImport.changeText}
      placeholder={es.importScreen.planPlaceholder}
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
