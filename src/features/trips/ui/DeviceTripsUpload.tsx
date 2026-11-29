import { es } from '../../../shared/i18n';
import { Button, Icon } from '../../../shared/ui';
import { useDeviceTripUpload } from '../model/accountTripQueries';
import styles from './trips.module.css';

/** Signed in with trips still only on this device: offers to move them into the account. */
export function DeviceTripsUpload() {
  const { deviceTrips, upload } = useDeviceTripUpload();
  const uploadedCount = upload.data;
  const hasFailed =
    upload.isError || (uploadedCount !== undefined && deviceTrips.length > 0 && !upload.isPending);
  if (deviceTrips.length === 0) {
    return uploadedCount !== undefined && uploadedCount > 0 ? (
      <p role="status" className={styles.uploadResult}>
        {es.home.deviceTrips.uploaded(uploadedCount)}
      </p>
    ) : null;
  }
  return (
    <aside
      className={styles.installBanner}
      aria-label={es.home.deviceTrips.title(deviceTrips.length)}
    >
      <Icon name="upload" />
      <div className={styles.installText}>
        <strong>{es.home.deviceTrips.title(deviceTrips.length)}</strong>
        <p>{es.home.deviceTrips.description}</p>
        {hasFailed && <p role="alert">{es.home.deviceTrips.failed}</p>}
      </div>
      <div className={styles.installActions}>
        <Button
          disabled={upload.isPending}
          onClick={() => {
            upload.mutate(deviceTrips);
          }}
        >
          {upload.isPending ? es.home.deviceTrips.uploading : es.home.deviceTrips.upload}
        </Button>
      </div>
    </aside>
  );
}
