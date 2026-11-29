import { useState } from 'react';
import type { SaveTripFailure, TripDestination } from '../../../domain/trip';
import { useGoogleConnection, useIsSavingToAccount, useSaveTrip } from '../../trips';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import styles from './import.module.css';

interface SaveTripActionsProps {
  readonly sourceText: string;
  readonly canSave: boolean;
  readonly onSaved: (tripId: string) => void;
}

function describeFailure(failure: SaveTripFailure | 'connectFailed'): string {
  if (failure === 'connectFailed') {
    return es.google.connectFailed;
  }
  return failure === 'invalidTrip' ? es.importScreen.saveFailed : es.sync.failures[failure];
}

/**
 * The final step of an import. Signed in, the trip goes to the account
 * (whatever the destination says). Otherwise, with Google configured, the trip becomes a new
 * Google Sheet (connecting first if needed); it can also stay on this device.
 */
export function SaveTripActions({ sourceText, canSave, onSaved }: SaveTripActionsProps) {
  const connection = useGoogleConnection();
  const saveTrip = useSaveTrip();
  const isSavingToAccount = useIsSavingToAccount();
  const [failure, setFailure] = useState<SaveTripFailure | 'connectFailed' | undefined>();

  async function save(destination: TripDestination) {
    setFailure(undefined);
    if (destination === 'googleSheet' && !connection.isConnected) {
      // The consent popup has to open straight from the click, before anything else is awaited.
      const connected = await connection.connect();
      if (!connected.ok) {
        setFailure('connectFailed');
        return;
      }
    }
    const result = await saveTrip.mutateAsync({ sourceText, destination });
    if (result.ok) {
      onSaved(result.value.tripId);
    } else {
      setFailure(result.error);
    }
  }

  const isBusy = saveTrip.isPending;
  if (isSavingToAccount || !connection.isAvailable) {
    return (
      <>
        <Button
          iconName="check"
          isFullWidth
          disabled={!canSave || isBusy}
          onClick={() => void save('device')}
          aria-describedby="save-hint"
        >
          {es.importScreen.saveTrip}
        </Button>
        <p id="save-hint" className={styles.hint}>
          {isSavingToAccount ? es.importScreen.saveToAccountHint : es.importScreen.saveTripHint}
        </p>
        {failure !== undefined && <p role="alert">{describeFailure(failure)}</p>}
      </>
    );
  }
  return (
    <>
      <Button
        iconName="check"
        isFullWidth
        disabled={!canSave || isBusy}
        onClick={() => void save('googleSheet')}
        aria-describedby="sheet-hint"
      >
        {isBusy ? es.importScreen.creatingSheet : es.importScreen.createSheet}
      </Button>
      <p id="sheet-hint" className={styles.hint}>
        {es.importScreen.createSheetHint}
      </p>
      <Button variant="ghost" disabled={!canSave || isBusy} onClick={() => void save('device')}>
        {es.importScreen.saveOnDeviceOnly}
      </Button>
      {failure !== undefined && <p role="alert">{describeFailure(failure)}</p>}
    </>
  );
}
