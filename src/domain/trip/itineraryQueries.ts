import {
  buildDayTimeline,
  countDaysBetween,
  getLocalDateTimeInZone,
  getMinutesSinceDate,
  MINUTES_PER_DAY,
  type IsoDate,
} from '../schedule';
import { buildPlaceQuery } from '../routing';
import type { Coordinates, ItineraryStop, Place, Restaurant, Trip } from './trip';

/** Meal option chosen by the traveller for each meal stop, keyed by {@link getStopId}. */
export type MealSelections = Readonly<Record<string, string>>;

/** Stable id of a stop within its trip (`paradaId` in the routes): `"{dia}-{orden}"`. */
export function getStopId(stop: Pick<ItineraryStop, 'dayNumber' | 'order'>): string {
  return `${String(stop.dayNumber)}-${String(stop.order)}`;
}

export function findStopById(trip: Trip, stopId: string): ItineraryStop | undefined {
  return trip.itinerary.find((stop) => getStopId(stop) === stopId);
}

export function getStopsOfDate(trip: Trip, date: IsoDate): ItineraryStop[] {
  return trip.itinerary.filter((stop) => stop.date === date);
}

export function findPlace(trip: Trip, placeId: string): Place | undefined {
  return trip.places.find((place) => place.id === placeId);
}

export function findRestaurant(trip: Trip, restaurantId: string): Restaurant | undefined {
  return trip.restaurants.find((restaurant) => restaurant.id === restaurantId);
}

/** The restaurant the traveller picked for a meal, or the prompt's main option. */
export function getSelectedMealOptionId(stop: ItineraryStop, selections: MealSelections): string {
  const selectedId = selections[getStopId(stop)];
  return selectedId !== undefined && stop.mealOptionIds.includes(selectedId)
    ? selectedId
    : stop.refId;
}

/** Where a stop happens on the map, if it has a known position. */
export function getStopCoordinates(
  trip: Trip,
  stop: ItineraryStop,
  selections: MealSelections,
): Coordinates | undefined {
  switch (stop.kind) {
    case 'activity':
      return findPlace(trip, stop.refId)?.coordinates;
    case 'meal':
      return findRestaurant(trip, getSelectedMealOptionId(stop, selections))?.coordinates;
    case 'accommodation':
      return trip.overview.accommodationCoordinates;
    case 'arrival':
    case 'departure':
      return undefined;
  }
}

/** What Google Maps should search for to open a stop's place by name, if it has a place. */
export function getStopPlaceQuery(
  trip: Trip,
  stop: ItineraryStop,
  selections: MealSelections,
): string | undefined {
  const { destination, accommodationAddress } = trip.overview;
  switch (stop.kind) {
    case 'activity': {
      const place = findPlace(trip, stop.refId);
      return place === undefined ? undefined : buildPlaceQuery(place, destination);
    }
    case 'meal': {
      const restaurant = findRestaurant(trip, getSelectedMealOptionId(stop, selections));
      return restaurant === undefined ? undefined : buildPlaceQuery(restaurant, destination);
    }
    case 'accommodation':
      return accommodationAddress;
    case 'arrival':
    case 'departure':
      return undefined;
  }
}

/** Start of each stop in minutes since the first midnight of the trip, after-midnight stops included. */
function getStopStartsSinceTripStart(trip: Trip): { stop: ItineraryStop; startMinutes: number }[] {
  const stopsByDay = new Map<number, ItineraryStop[]>();
  for (const stop of trip.itinerary) {
    stopsByDay.set(stop.dayNumber, [...(stopsByDay.get(stop.dayNumber) ?? []), stop]);
  }
  return [...stopsByDay.values()].flatMap((dayStops) =>
    buildDayTimeline(
      dayStops.map((stop) => ({
        stop,
        startTime: stop.startTime,
        durationMinutes: stop.durationMinutes,
        transferMinutes: stop.transferToNext.minutes,
      })),
    ).map((entry) => ({
      stop: entry.stop.stop,
      startMinutes:
        countDaysBetween(trip.overview.startDate, entry.stop.stop.date) * MINUTES_PER_DAY +
        entry.startMinutes,
    })),
  );
}

/**
 * The next stop to start, judged with the current time in the trip's time zone.
 * Before the trip it is the first stop; once the last one has started there is none.
 */
export function getNextStop(trip: Trip, now: Date): ItineraryStop | undefined {
  return getNextStopMatching(trip, now, () => true);
}

/** Like {@link getNextStop}, but only among the stops that satisfy `isWanted`. */
export function getNextStopMatching(
  trip: Trip,
  now: Date,
  isWanted: (stop: ItineraryStop) => boolean,
): ItineraryStop | undefined {
  const localNow = getLocalDateTimeInZone(now, trip.overview.timeZone);
  const nowMinutes = getMinutesSinceDate(localNow, trip.overview.startDate);
  return getStopStartsSinceTripStart(trip).find(
    (entry) => entry.startMinutes > nowMinutes && isWanted(entry.stop),
  )?.stop;
}

/** Today in the destination's calendar. */
export function getTripToday(trip: Trip, now: Date): IsoDate {
  return getLocalDateTimeInZone(now, trip.overview.timeZone).date;
}

/** The day a trip opens on: today while travelling, otherwise the first day. */
export function getFocusDate(trip: Trip, now: Date): IsoDate {
  const today = getTripToday(trip, now);
  const isDuringTrip = today >= trip.overview.startDate && today <= trip.overview.endDate;
  return isDuringTrip ? today : trip.overview.startDate;
}

/** Whole days from `today` to the first day of the trip (0 on that day, negative afterwards). */
export function getDaysUntilTrip(trip: Trip, today: IsoDate): number {
  return countDaysBetween(today, trip.overview.startDate);
}

/**
 * Tickets still to book: notices of type `reservar` plus visited places that
 * require a reservation. A place counted by both is counted once.
 */
export function countPendingReservations(trip: Trip): number {
  const visitedPlaceIds = new Set(
    trip.itinerary.filter((stop) => stop.kind === 'activity').map((stop) => stop.refId),
  );
  const pendingKeys = new Set<string>();
  for (const notice of trip.notices.filter((candidate) => candidate.kind === 'reserve')) {
    pendingKeys.add(notice.refId ?? notice.message);
  }
  for (const place of trip.places) {
    if (place.requiresReservation === true && visitedPlaceIds.has(place.id)) {
      pendingKeys.add(place.id);
    }
  }
  return pendingKeys.size;
}
