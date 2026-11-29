import { useNavigate } from 'react-router';
import { useGoogleConnection } from '../../trips';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Button } from '../../../shared/ui';
import { useOpenSharedTrip, type OpenSharedTripError } from '../model/sharingQueries';
import styles from './sharing.module.css';

function describeError(error: OpenSharedTripError): string | undefined {
  switch (error) {
    case 'cancelled':
      return undefined;
    case 'pickerUnavailable':
      return es.sharing.openShared.pickerFailed;
    case 'invalidTrip':
      return es.sharing.openShared.notTrip;
    default:
      return es.sync.failures[error];
  }
}

/** "Abrir viaje compartido conmigo": choose the Sheet in Google Picker and open the trip. */
export function OpenSharedTripButton() {
  const connection = useGoogleConnection();
  const openSharedTrip = useOpenSharedTrip();
  const navigate = useNavigate();
  if (!connection.isAvailable) {
    return null;
  }
  const result = openSharedTrip.data;
  const errorText = result?.ok === false ? describeError(result.error) : undefined;
  return (
    <>
      <Button
        variant="secondary"
        iconName="share"
        isFullWidth
        disabled={!openSharedTrip.isAvailable || openSharedTrip.isPending}
        aria-describedby={openSharedTrip.isAvailable ? undefined : 'open-shared-hint'}
        onClick={() => {
          openSharedTrip.mutate(undefined, {
            onSuccess: (opened) => {
              if (opened.ok) {
                void navigate(routes.trip(opened.value.tripId));
              }
            },
          });
        }}
      >
        {openSharedTrip.isPending ? es.sharing.openShared.opening : es.sharing.openShared.action}
      </Button>
      {!openSharedTrip.isAvailable && (
        <p id="open-shared-hint" className={styles.hint}>
          {es.sharing.openShared.unavailable}
        </p>
      )}
      {errorText !== undefined && (
        <p role="alert" className={styles.error}>
          {errorText}
        </p>
      )}
    </>
  );
}
