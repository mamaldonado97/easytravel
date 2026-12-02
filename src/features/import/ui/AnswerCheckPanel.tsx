import { useId, type ReactNode } from 'react';
import { useCopyToClipboard } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { Button, EmptyState } from '../../../shared/ui';
import type { ImportValidationReport } from '../model/validationReport';
import { ValidationReport } from './ValidationReport';
import styles from './import.module.css';

interface AnswerCheckPanelProps {
  readonly text: string;
  readonly onTextChange: (text: string) => void;
  readonly placeholder: string;
  /** What to say under the text while it is checked, or after a correction is applied. */
  readonly statusMessage: string | undefined;
  readonly report: ImportValidationReport | undefined;
  readonly correctionMessage: string;
  /** Shown above the report, e.g. to apply a correction pasted on its own. */
  readonly notice?: ReactNode;
  /** The button that saves the result, with its hint. */
  readonly saveAction: ReactNode;
  readonly onCancel: () => void;
}

/**
 * The step where the AI's answer is pasted: the text, its live validation, the
 * correction to send back when it has errors, and save or cancel.
 */
export function AnswerCheckPanel(props: AnswerCheckPanelProps) {
  const clipboard = useCopyToClipboard();
  const textareaId = useId();
  const hasErrors = props.report?.issues.some((issue) => issue.severity === 'error') === true;
  return (
    <>
      <label className={styles.textareaLabel} htmlFor={textareaId}>
        {es.importScreen.textareaLabel}
      </label>
      <textarea
        id={textareaId}
        className={styles.textarea}
        value={props.text}
        placeholder={props.placeholder}
        spellCheck={false}
        onChange={(event) => {
          props.onTextChange(event.target.value);
        }}
      />
      <p className={styles.statusLine} aria-live="polite">
        {props.statusMessage}
      </p>
      {props.notice}
      {props.report === undefined ? (
        <EmptyState iconName="upload" message={es.importScreen.emptyState} />
      ) : (
        <ValidationReport report={props.report} />
      )}
      <div className={styles.footerActions}>
        {hasErrors && (
          <Button
            variant="secondary"
            iconName="copy"
            isFullWidth
            onClick={() => void clipboard.copy(props.correctionMessage)}
          >
            {es.importScreen.copyCorrection}
          </Button>
        )}
        {clipboard.status === 'copied' && <p role="status">{es.importScreen.correctionCopied}</p>}
        {clipboard.status === 'failed' && (
          <div role="alert">
            <p>{es.importScreen.copyFailed}</p>
            <textarea className={styles.fallbackText} readOnly value={props.correctionMessage} />
          </div>
        )}
        {props.saveAction}
        <Button variant="ghost" isFullWidth onClick={props.onCancel}>
          {es.planner.cancel}
        </Button>
      </div>
    </>
  );
}
