import { useNow } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import {
  ButtonLink,
  EmptyState,
  ErrorState,
  InstallBanner,
  LoadingState,
  ScreenHeader,
} from '../../../shared/ui';
import { buildTripCardModel, describeTripDeletion, type TripCardModel } from '../model/tripCard';
import { useDeleteTrip, useTripList } from '../model/tripQueries';
import { AccountMenu } from '../../account';
import { DeviceTripsUpload } from './DeviceTripsUpload';
import { TripCard } from './TripCard';
import styles from './trips.module.css';

/** "Mis viajes": the trips of the account (or this device), plus the way to add one. */
export function TripsScreen() {
  const tripsQuery = useTripList();
  const deleteTrip = useDeleteTrip();
  const now = useNow();

  function confirmAndDelete(card: TripCardModel) {
    if (window.confirm(describeTripDeletion(card).question)) {
      deleteTrip.mutate(card.tripId);
    }
  }

  return (
    <main className={styles.page}>
      <ScreenHeader title={es.home.title} />
      <AccountMenu />
      <InstallBanner />
      <DeviceTripsUpload />
      <div className={styles.actions}>
        <ButtonLink to={routes.planTrip()} iconName="plus" isFullWidth>
          {es.home.importNew}
        </ButtonLink>
        <ButtonLink to={routes.importTrip()} variant="ghost" isFullWidth>
          {es.home.importLegacy}
        </ButtonLink>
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
