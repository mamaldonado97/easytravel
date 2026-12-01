import { formatTimeOfDay, listIsoDatesBetween, type IsoDate } from '../../../domain/schedule';
import {
  canTickOffStop,
  findPlace,
  findReservationForStop,
  type Bookings,
  getStopId,
  getStopsOfDate,
  type ItineraryStop,
  type MealSelections,
  type TransferMode,
  type Trip,
} from '../../../domain/trip';
import {
  es,
  formatDuration,
  formatMoney,
  formatShortDate,
  formatTimeSpan,
} from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { describeBooking } from '../../reservations';
import type { Fact, TabLink } from '../../../shared/ui';
import { describeTransfer, getStopDescription, getStopTag, type StopTag } from './stopPresentation';

export interface StopView {
  readonly stopId: string;
  readonly title: string;
  readonly kindLabel: string;
  readonly startTime: string;
  readonly duration: string | undefined;
  readonly description: string | undefined;
  readonly tag: StopTag | undefined;
  /** Where tapping the stop leads: a visit opens its place, a meal its options. */
  readonly link: string | undefined;
  readonly transferToNext: string | undefined;
  readonly transferMode: TransferMode;
  /** Visits and meals can be ticked off; arrivals, departures and the accommodation cannot. */
  readonly canBeVisited: boolean;
  readonly isVisited: boolean;
  /** For stops that need booking: "Reservado · 14:00" or "Sin reservar". */
  readonly reservation: { readonly label: string; readonly isBooked: boolean } | undefined;
}

export interface DayView {
  readonly date: IsoDate;
  readonly dateLabel: string;
  readonly tabs: readonly TabLink[];
  readonly facts: readonly Fact[];
  readonly stops: readonly StopView[];
}

/** Visits open their place and meals their options; other stops lead nowhere. */
function getStopLink(tripId: string, stop: ItineraryStop): string | undefined {
  if (stop.kind === 'activity') {
    return routes.place(tripId, stop.refId);
  }
  return stop.kind === 'meal' ? routes.meal(tripId, getStopId(stop)) : undefined;
}

interface DayViewParams {
  readonly trip: Trip;
  readonly tripId: string;
  readonly date: IsoDate;
  readonly visitedStopIds: readonly string[];
  readonly mealSelections: MealSelections;
  readonly bookings: Bookings;
}

function describeStopReservation(
  params: DayViewParams,
  stop: ItineraryStop,
): StopView['reservation'] {
  const { trip, mealSelections, bookings } = params;
  const reservation = findReservationForStop({ trip, stop, selections: mealSelections });
  if (reservation === undefined) {
    return undefined;
  }
  const booking = bookings[reservation.reservationId];
  return booking === undefined
    ? { label: es.reservations.notBooked, isBooked: false }
    : { label: describeBooking(booking.time), isBooked: true };
}

function buildStopView(params: DayViewParams, stop: ItineraryStop): StopView {
  const { trip, tripId, visitedStopIds, mealSelections } = params;
  const canBeVisited = canTickOffStop(stop);
  return {
    stopId: getStopId(stop),
    title: stop.title,
    kindLabel: es.stopKinds[stop.kind],
    startTime: formatTimeOfDay(stop.startTime),
    duration: stop.durationMinutes > 0 ? formatDuration(stop.durationMinutes) : undefined,
    description: getStopDescription(trip, stop, mealSelections),
    tag: getStopTag(trip, stop),
    link: getStopLink(tripId, stop),
    transferToNext: describeTransfer(stop.transferToNext),
    transferMode: stop.transferToNext.mode,
    canBeVisited,
    isVisited: canBeVisited && visitedStopIds.includes(getStopId(stop)),
    reservation: describeStopReservation(params, stop),
  };
}

function sumPaidTickets(trip: Trip, stops: readonly ItineraryStop[]): number {
  return stops
    .filter((stop) => stop.kind === 'activity')
    .map((stop) => findPlace(trip, stop.refId))
    .reduce(
      (total, place) => total + (place?.recommendation === 'pay' ? (place.adultPrice ?? 0) : 0),
      0,
    );
}

function buildFacts(trip: Trip, date: IsoDate, stops: readonly ItineraryStop[]): Fact[] {
  const firstStop = stops.at(0);
  const lastStop = stops.at(-1);
  const sunset = trip.days.find((day) => day.date === date)?.sunset;
  const visitCount = stops.filter(
    (stop) => stop.kind === 'activity' || stop.kind === 'meal',
  ).length;
  return [
    {
      label: es.day.facts.schedule,
      value:
        firstStop === undefined || lastStop === undefined
          ? es.day.noSchedule
          : formatTimeSpan(firstStop.startTime, lastStop.endTime),
    },
    { label: es.day.facts.stops, value: String(visitCount) },
    {
      label: es.day.facts.sunset,
      value: sunset === undefined ? es.day.noSchedule : formatTimeOfDay(sunset),
    },
    {
      label: es.day.facts.tickets,
      value: formatMoney(sumPaidTickets(trip, stops), trip.overview.currency),
    },
  ];
}

/** Everything the Day screen shows for one date of the trip. */
export function buildDayView(params: DayViewParams): DayView {
  const { trip, tripId, date } = params;
  const stops = getStopsOfDate(trip, date);
  const tabs = listIsoDatesBetween(trip.overview.startDate, trip.overview.endDate).map(
    (tripDate, index) => ({
      to: routes.day(tripId, tripDate),
      label: es.day.tabLabel(index + 1),
      detail: formatShortDate(tripDate),
    }),
  );
  return {
    date,
    dateLabel: formatShortDate(date),
    tabs,
    facts: buildFacts(trip, date, stops),
    stops: stops.map((stop) => buildStopView(params, stop)),
  };
}

/** Whether a route date belongs to the trip. */
export function isTripDate(trip: Trip, date: string): date is IsoDate {
  return (
    date >= trip.overview.startDate &&
    date <= trip.overview.endDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  );
}
