import { useNow } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import {
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenHeader,
} from '../../../shared/ui';
import { buildTripCardModel, type TripCardModel } from '../model/tripCard';
import { useDeleteTrip, useTripList } from '../model/tripQueries';
import { TripCard } from './TripCard';
import styles from './trips.module.css';

/** "Mis viajes": every trip on this device, plus the ways to add one. */
export function TripsScreen() {
  const tripsQuery = useTripList();
  const deleteTrip = useDeleteTrip();
  const now = useNow();

  function confirmAndDelete(card: TripCardModel) {
    if (window.confirm(es.home.deleteConfirmation(card.destination))) {
      deleteTrip.mutate(card.tripId);
    }
  }

  return (
    <main className={styles.page}>
      <ScreenHeader title={es.home.title} />
      <div className={styles.actions}>
        <ButtonLink to={routes.importTrip()} iconName="plus" isFullWidth>
          {es.home.importNew}
        </ButtonLink>
        <Button
          variant="secondary"
          iconName="share"
          isFullWidth
          disabled
          aria-describedby="shared-hint"
        >
          {es.home.openShared}
        </Button>
        <p id="shared-hint" className={styles.hint}>
          {es.home.openSharedUnavailable}
        </p>
      </div>
      {tripsQuery.isPending && <LoadingState />}
      {tripsQuery.isError && <ErrorState onRetry={() => void tripsQuery.refetch()} />}
      {tripsQuery.isSuccess && tripsQuery.data.length === 0 && (
        <EmptyState iconName="map" message={es.home.emptyState} />
      )}
      {tripsQuery.isSuccess && tripsQuery.data.length > 0 && (
        <ul className={styles.tripList}>
          {tripsQuery.data.map((storedTrip) => (
            <li key={storedTrip.tripId}>
              <TripCard card={buildTripCardModel(storedTrip, now)} onDelete={confirmAndDelete} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
