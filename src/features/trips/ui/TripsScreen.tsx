import type { ReactNode } from 'react';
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
import { useGoogleConnection } from '../model/GoogleConnectionContext';
import { useDeleteTrip, useTripDiscovery, useTripList } from '../model/tripQueries';
import { AccountMenu } from '../../account';
import { InstallBanner } from './InstallBanner';
import { TripCard } from './TripCard';
import styles from './trips.module.css';

interface TripsScreenProps {
  /** "Abrir viaje compartido conmigo", supplied by the sharing feature. */
  readonly openSharedTripAction?: ReactNode;
}

/** "Mis viajes": every trip on this device, plus the ways to add one. */
export function TripsScreen({ openSharedTripAction }: TripsScreenProps) {
  const tripsQuery = useTripList();
  const deleteTrip = useDeleteTrip();
  const now = useNow();
  const connection = useGoogleConnection();
  useTripDiscovery();

  function confirmAndDelete(card: TripCardModel) {
    const question = card.isInGoogleSheet
      ? es.home.removeConfirmation(card.destination)
      : es.home.deleteConfirmation(card.destination);
    if (window.confirm(question)) {
      deleteTrip.mutate(card.tripId);
    }
  }

  return (
    <main className={styles.page}>
      <ScreenHeader title={es.home.title} />
      <AccountMenu />
      <InstallBanner />
      <div className={styles.actions}>
        <ButtonLink to={routes.importTrip()} iconName="plus" isFullWidth>
          {es.home.importNew}
        </ButtonLink>
        {openSharedTripAction}
      </div>
      {connection.isAvailable && !connection.isConnected && (
        <div className={styles.connectPrompt}>
          <p>{es.home.connectToFindTrips}</p>
          <Button variant="secondary" onClick={() => void connection.connect()}>
            {es.google.connect}
          </Button>
        </div>
      )}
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
