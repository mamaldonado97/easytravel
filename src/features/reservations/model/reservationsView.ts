import { formatTimeOfDay, type IsoDate } from '../../../domain/schedule';
import {
  listReservations,
  type Bookings,
  type PricePerPerson,
  type Reservation,
  type Trip,
} from '../../../domain/trip';
import { es, formatMoney, formatMoneyRange, formatShortDate } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';

export interface ReservationItemView {
  readonly reservationId: string;
  readonly title: string;
  readonly advice: string | undefined;
  readonly placeLink: string | undefined;
  readonly bookingUrl: string | undefined;
  /** "sáb, 12 dic · 10:00", from the itinerary. */
  readonly when: string | undefined;
  /** "17 € por persona". */
  readonly price: string | undefined;
}

/** A pending one, or one just marked that stays in place until its card is finished. */
export interface PendingReservationView extends ReservationItemView {
  readonly isJustBooked: boolean;
  readonly time: string | undefined;
  readonly note: string | undefined;
}

export interface BookedReservationView extends ReservationItemView {
  /** "Reservado · 14:00", or "Reservado" without a time. */
  readonly status: string;
  readonly time: string | undefined;
  readonly note: string | undefined;
  readonly isToday: boolean;
}

export interface ReservationsView {
  readonly pending: readonly PendingReservationView[];
  readonly booked: readonly BookedReservationView[];
  readonly pendingCount: number;
}

function formatPrice(price: PricePerPerson | undefined, currency: string): string | undefined {
  if (price === undefined) {
    return undefined;
  }
  const amount =
    price.minimum === price.maximum
      ? formatMoney(price.minimum, currency)
      : formatMoneyRange(price.minimum, price.maximum, currency);
  return es.reservations.pricePerPerson(amount);
}

function buildItemView(params: {
  readonly trip: Trip;
  readonly tripId: string;
  readonly reservation: Reservation;
}): ReservationItemView {
  const { trip, tripId, reservation } = params;
  const date = reservation.date;
  return {
    reservationId: reservation.reservationId,
    title: reservation.title,
    advice: reservation.advice,
    placeLink:
      reservation.placeId === undefined ? undefined : routes.place(tripId, reservation.placeId),
    bookingUrl: reservation.bookingUrl,
    when:
      date === undefined
        ? undefined
        : reservation.startTime === undefined
          ? formatShortDate(date)
          : es.reservations.whenAt(formatShortDate(date), formatTimeOfDay(reservation.startTime)),
    price: formatPrice(reservation.pricePerPerson, trip.overview.currency),
  };
}

// Later than any trip date, so reservations without a day (a general notice) go last.
const UNDATED = '9999-12-31';

function compareByDate(first: Reservation, second: Reservation): number {
  return (first.date ?? UNDATED).localeCompare(second.date ?? UNDATED);
}

/** Today's first while travelling, then the rest by day. */
function compareForToday(today: IsoDate | undefined) {
  return (first: Reservation, second: Reservation) =>
    Number(second.date === today) - Number(first.date === today) || compareByDate(first, second);
}

/**
 * The Reservas screen: pending ones by day, and the ones already booked, by
 * day too but with today's first while the trip is on. The ones just marked
 * (`justBookedIds`) stay among the pending until their card is finished, so
 * nothing moves under the person's finger; they no longer count as pending.
 */
export function buildReservationsView(params: {
  readonly trip: Trip;
  readonly tripId: string;
  readonly bookings: Bookings;
  /** The destination's date, only while the trip is on. */
  readonly today: IsoDate | undefined;
  readonly justBookedIds: readonly string[];
}): ReservationsView {
  const { trip, tripId, bookings, today } = params;
  const reservations = listReservations(trip);
  const isJustBooked = (reservation: Reservation) =>
    params.justBookedIds.includes(reservation.reservationId) &&
    bookings[reservation.reservationId] !== undefined;
  const isPending = (reservation: Reservation) => bookings[reservation.reservationId] === undefined;
  const pending = reservations
    .filter((reservation) => isPending(reservation) || isJustBooked(reservation))
    .sort(compareByDate)
    .map((reservation) => ({
      ...buildItemView({ trip, tripId, reservation }),
      isJustBooked: isJustBooked(reservation),
      time: bookings[reservation.reservationId]?.time,
      note: bookings[reservation.reservationId]?.note,
    }));
  const booked = reservations
    .filter((reservation) => !isPending(reservation) && !isJustBooked(reservation))
    .sort(compareForToday(today))
    .map((reservation) => {
      const booking = bookings[reservation.reservationId];
      return {
        ...buildItemView({ trip, tripId, reservation }),
        status: describeBooking(booking?.time),
        time: booking?.time,
        note: booking?.note,
        isToday: today !== undefined && reservation.date === today,
      };
    });
  return {
    pending,
    booked,
    pendingCount: reservations.filter(isPending).length,
  };
}

/** "Reservado · 14:00", or just "Reservado". */
export function describeBooking(time: string | undefined): string {
  return time === undefined ? es.reservations.booked : es.reservations.bookedAt(time);
}
