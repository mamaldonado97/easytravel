import { listIsoDatesBetween } from '../../../domain/schedule';
import {
  countPendingReservations,
  getDaysUntilTrip,
  getTripToday,
  type StoredTrip,
} from '../../../domain/trip';
import { es, formatDateRange } from '../../../shared/i18n';

export interface TripCardModel {
  readonly tripId: string;
  readonly destination: string;
  readonly country: string;
  readonly dateRange: string;
  readonly stopCount: number;
  readonly countdown: string;
  readonly pendingReservationCount: number;
  readonly isInGoogleSheet: boolean;
  readonly isShared: boolean;
}

/** What a trip card on "Mis viajes" shows. */
export function buildTripCardModel(storedTrip: StoredTrip, now: Date): TripCardModel {
  const { trip } = storedTrip;
  const tripDayCount = listIsoDatesBetween(trip.overview.startDate, trip.overview.endDate).length;
  const daysUntilTrip = getDaysUntilTrip(trip, getTripToday(trip, now));
  return {
    tripId: storedTrip.tripId,
    destination: trip.overview.destination,
    country: trip.overview.country,
    dateRange: formatDateRange(trip.overview.startDate, trip.overview.endDate),
    stopCount: trip.itinerary.filter((stop) => stop.kind === 'activity' || stop.kind === 'meal')
      .length,
    countdown: es.home.countdown(daysUntilTrip, tripDayCount),
    pendingReservationCount: countPendingReservations(trip),
    isInGoogleSheet: storedTrip.storage.kind === 'googleSheet',
    isShared: storedTrip.storage.kind === 'googleSheet' && storedTrip.storage.isShared,
  };
}
