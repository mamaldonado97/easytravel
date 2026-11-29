import { Link } from 'react-router';
import type { StoredTrip } from '../../../domain/trip';
import { useOnlineStatus } from '../../../shared/hooks';
import { es, formatTimestamp } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Button } from '../../../shared/ui';
import { useGoogleConnection } from '../model/GoogleConnectionContext';
import { useTripSync } from '../model/tripQueries';
import styles from './trips.module.css';

interface SyncStatusProps {
  readonly storedTrip: StoredTrip;
}

function ConnectButton() {
  const connection = useGoogleConnection();
  return (
    <Button variant="secondary" onClick={() => void connection.connect()}>
      {es.google.connect}
    </Button>
  );
}

/**
 * The line above a Sheet trip: when it was last synchronised, a link to the
 * Sheet, and whatever needs the traveller's attention.
 */
export function SyncStatus({ storedTrip }: SyncStatusProps) {
  const sync = useTripSync(storedTrip);
  const connection = useGoogleConnection();
  const isOnline = useOnlineStatus();
  const { storage } = storedTrip;
  if (storage.kind !== 'googleSheet') {
    return null;
  }
  const failure = sync.data?.ok === false ? sync.data.error : undefined;
  const statusText = sync.isFetching
    ? es.sync.syncing
    : storage.lastSyncedAt === undefined
      ? es.sync.neverSynced
      : es.sync.lastSynced(formatTimestamp(storage.lastSyncedAt));
  return (
    <section className={styles.syncStatus} aria-label={es.sync.statusLabel}>
      <p className={styles.syncLine} aria-live="polite">
        <span>{statusText}</span>
        <a href={storage.spreadsheetUrl} target="_blank" rel="noreferrer">
          {es.sync.openSheet}
        </a>
      </p>
      {connection.isAvailable && !connection.isConnected && isOnline && (
        <div className={styles.syncNotice}>
          <p>{es.sync.notConnected}</p>
          <ConnectButton />
        </div>
      )}
      {failure !== undefined && failure !== 'offline' && connection.isConnected && (
        <div className={styles.syncNotice} role="alert">
          <p>{es.sync.failures[failure]}</p>
          <Button variant="secondary" onClick={() => void sync.refetch()}>
            {es.sync.retry}
          </Button>
        </div>
      )}
      {storage.pendingChangeCount > 0 && (
        <p className={styles.syncNotice}>{es.sync.pending(storage.pendingChangeCount)}</p>
      )}
      {storage.invalidSheetText !== undefined && (
        <div className={styles.syncNotice} role="alert">
          <p>{es.sync.invalidSheet}</p>
          <Link to={routes.sheetReport(storedTrip.tripId)}>{es.sync.viewReport}</Link>
        </div>
      )}
    </section>
  );
}
