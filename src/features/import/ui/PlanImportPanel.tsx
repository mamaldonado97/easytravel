import { useCopyToClipboard } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { Button, EmptyState } from '../../../shared/ui';
import { usePlanImport, type PlanImportOptions } from '../model/v4/usePlanImport';
import { SaveTripActions } from './SaveTripActions';
import { ValidationReport } from './ValidationReport';
import styles from './import.module.css';

interface PlanImportPanelProps extends PlanImportOptions {
  readonly onSaved: (tripId: string) => void;
  readonly onCancel: () => void;
}

/** Paste the AI's v4 answer, see it validated, ask the AI for corrections and save the trip. */
export function PlanImportPanel({ onSaved, onCancel, ...options }: PlanImportPanelProps) {
  const planImport = usePlanImport(options);
  const clipboard = useCopyToClipboard();
  const { report } = planImport;
  const hasErrors = report?.issues.some((issue) => issue.severity === 'error') === true;

  return (
    <>
      <label className={styles.textareaLabel} htmlFor="plan-answer">
        {es.importScreen.textareaLabel}
      </label>
      <textarea
        id="plan-answer"
        className={styles.textarea}
        value={planImport.text}
        placeholder={es.importScreen.planPlaceholder}
        spellCheck={false}
        onChange={(event) => {
          planImport.changeText(event.target.value);
        }}
      />
      <p className={styles.statusLine} aria-live="polite">
        {planImport.isValidating && es.importScreen.validating}
        {planImport.appliedKeys.length > 0 &&
          es.importScreen.correctionApplied(planImport.appliedKeys)}
      </p>

      {report?.kind === 'correction' && (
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
      )}

      {report === undefined ? (
        <EmptyState iconName="upload" message={es.importScreen.emptyState} />
      ) : (
        <ValidationReport report={report} />
      )}

      <div className={styles.footerActions}>
        {hasErrors && (
          <Button
            variant="secondary"
            iconName="copy"
            isFullWidth
            onClick={() => void clipboard.copy(planImport.correctionMessage)}
          >
            {es.importScreen.copyCorrection}
          </Button>
        )}
        {clipboard.status === 'copied' && <p role="status">{es.importScreen.correctionCopied}</p>}
        {clipboard.status === 'failed' && (
          <div role="alert">
            <p>{es.importScreen.copyFailed}</p>
            <textarea
              className={styles.fallbackText}
              readOnly
              value={planImport.correctionMessage}
            />
          </div>
        )}
        <SaveTripActions
          sourceText={planImport.sourceText ?? ''}
          canSave={planImport.sourceText !== undefined}
          onSaved={onSaved}
        />
        <Button variant="ghost" isFullWidth onClick={onCancel}>
          {es.planner.cancel}
        </Button>
      </div>
    </>
  );
}
