import { Navigate, Outlet, useLocation, useParams } from 'react-router';
import { countPendingReservations, getFocusDate } from '../../../domain/trip';
import { useNow, useOnlineStatus } from '../../../shared/hooks';
import { es, formatTimestamp } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import {
  BottomNav,
  ButtonLink,
  ErrorState,
  LoadingState,
  OfflineBanner,
  type BottomNavItem,
} from '../../../shared/ui';
import { useTripLiveUpdates } from '../model/accountTripQueries';
import { useStoredTrip } from '../model/tripQueries';
import type { TripOutletContext } from '../model/useCurrentTrip';
import styles from './trips.module.css';

const DATE_SEGMENT = /\/(?:dia|mapa)\/(\d{4}-\d{2}-\d{2})$/;

/**
 * Loads the trip of `/viaje/:tripId/…` once, shows the bottom navigation and
 * the offline banner, and hands the trip to the nested screen.
 */
export function TripLayout() {
  const { tripId = '' } = useParams();
  const { pathname } = useLocation();
  const now = useNow();
  const isOnline = useOnlineStatus();
  const tripQuery = useStoredTrip(tripId);
  useTripLiveUpdates(tripId);

  if (tripQuery.isPending) {
    return <LoadingState />;
  }
  if (tripQuery.isError) {
    return <ErrorState onRetry={() => void tripQuery.refetch()} />;
  }
  const storedTrip = tripQuery.data;
  if (storedTrip === null) {
    return (
      <ErrorState title={es.common.notFoundTitle} message={es.common.tripNotFound}>
        <ButtonLink to={routes.home()} variant="secondary">
          {es.common.goHome}
        </ButtonLink>
      </ErrorState>
    );
  }

  const { trip } = storedTrip;
  const viewedDate = DATE_SEGMENT.exec(pathname)?.[1] ?? getFocusDate(trip, now);
  if (pathname.replace(/\/$/, '') === routes.trip(tripId)) {
    return <Navigate to={routes.day(tripId, viewedDate)} replace />;
  }
  const pendingReservationCount = countPendingReservations(trip, storedTrip.bookings);
  const navItems: BottomNavItem[] = [
    {
      to: routes.day(tripId, viewedDate),
      label: es.nav.day,
      iconName: 'calendar',
      isActive: ['/dia/', '/lugar/', '/comida/'].some((segment) => pathname.includes(segment)),
    },
    {
      to: routes.map(tripId, viewedDate),
      label: es.nav.map,
      iconName: 'map',
      isActive: pathname.includes('/mapa/'),
    },
    {
      to: routes.reservations(tripId),
      label: es.nav.reservations,
      iconName: 'ticket',
      badge: {
        count: pendingReservationCount,
        accessibleLabel: es.reservations.navLabel(pendingReservationCount),
      },
    },
    { to: routes.summary(tripId), label: es.nav.summary, iconName: 'summary' },
  ];
  const outletContext: TripOutletContext = { storedTrip };

  return (
    <div className={styles.tripLayout}>
      {!isOnline && <OfflineBanner savedAtText={formatTimestamp(storedTrip.savedAt)} />}
      <main className={styles.tripContent}>
        <Outlet context={outletContext} />
      </main>
      <BottomNav label={es.nav.label} items={navItems} />
    </div>
  );
}
