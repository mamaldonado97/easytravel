import { useState } from 'react';
import { useIsSavingToAccount, useSaveTrip } from '../../trips';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import styles from './import.module.css';

interface SaveTripActionsProps {
  readonly sourceText: string;
  readonly canSave: boolean;
  readonly onSaved: (tripId: string) => void;
}

/** The final step of an import: the trip goes to the account when signed in, else to this device. */
export function SaveTripActions({ sourceText, canSave, onSaved }: SaveTripActionsProps) {
  const saveTrip = useSaveTrip();
  const isSavingToAccount = useIsSavingToAccount();
  const [hasFailed, setHasFailed] = useState(false);

  async function save() {
    setHasFailed(false);
    const result = await saveTrip.mutateAsync(sourceText);
    if (result.ok) {
      onSaved(result.value.tripId);
    } else {
      setHasFailed(true);
    }
  }

  return (
    <>
      <Button
        iconName="check"
        isFullWidth
        disabled={!canSave || saveTrip.isPending}
        onClick={() => void save()}
        aria-describedby="save-hint"
      >
        {es.importScreen.saveTrip}
      </Button>
      <p id="save-hint" className={styles.hint}>
        {isSavingToAccount ? es.importScreen.saveToAccountHint : es.importScreen.saveTripHint}
      </p>
      {hasFailed && <p role="alert">{es.importScreen.saveFailed}</p>}
    </>
  );
}
