import { useEffect, useId, useRef } from 'react';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import styles from './planner.module.css';

interface StartOverConfirmationProps {
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** Asks before dropping the trip being planned; shown only after tapping the header button. */
export function StartOverConfirmation({ onConfirm, onCancel }: StartOverConfirmationProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const questionId = useId();

  // Focus goes to the harmless choice, so a second tap does not discard by accident.
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <div className={styles.startOver} role="alertdialog" aria-labelledby={questionId}>
      <p id={questionId} className={styles.startOverQuestion}>
        {es.planner.startOverQuestion}
      </p>
      <div className={styles.startOverActions}>
        <Button variant="danger" onClick={onConfirm}>
          {es.planner.startOverConfirm}
        </Button>
        <Button ref={cancelRef} variant="secondary" onClick={onCancel}>
          {es.planner.cancel}
        </Button>
      </div>
    </div>
  );
}
