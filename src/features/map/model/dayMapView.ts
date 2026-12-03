import { formatTimeOfDay, listIsoDatesBetween, type IsoDate } from '../../../domain/schedule';
import {
  buildGoogleMapsRouteUrl,
  canBuildGoogleMapsRoute,
  MAXIMUM_STOPS_PER_ROUTE_URL,
  buildAddressQuery,
} from '../../../domain/routing';
import {
  findPlace,
  findRestaurant,
  getSelectedMealOptionId,
  getStopCoordinates,
  getStopId,
  getStopPlaceQuery,
  getStopsOfDate,
  isAirportStop,
  type Coordinates,
  type ItineraryStop,
  type MealSelections,
  type Trip,
} from '../../../domain/trip';
import { es, formatShortDate } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import type { TabLink } from '../../../shared/ui';

/** Marker colour group, matching the tag colours of the Day screen. */
export type MapPointTone = 'free' | 'exterior' | 'paid' | 'meal' | 'accommodation' | 'airport';

/**
 * A numbered stop, or one of the day's ends: the accommodation (a house) or,
 * when flying, the airport on the arrival and departure days (a plane).
 */
export type MapMarker = 'stop' | 'accommodation' | 'airport';

export interface MapPoint {
  /** Unique within the day: the stop id, or the end it stands for. */
  readonly pointId: string;
  readonly marker: MapMarker;
  /** Position among the numbered stops; the day's ends are not numbered. */
  readonly order: number | undefined;
  readonly title: string;
  readonly time: string | undefined;
  readonly tone: MapPointTone;
  readonly coordinates: Coordinates;
  /** What Google Maps searches for, so routes go through the places themselves. */
  readonly placeQuery: string;
  readonly link: string;
  readonly isLunch: boolean;
}

export type DayRouteKind = 'morning' | 'afternoon' | 'fullDay';

export interface DayRoute {
  readonly kind: DayRouteKind;
  readonly label: string;
  readonly description: string;
  /** `undefined` when the route has more stops than Google Maps accepts in one link. */
  readonly url: string | undefined;
}

export interface DayMapView {
  readonly tabs: readonly TabLink[];
  readonly points: readonly MapPoint[];
  readonly routes: readonly DayRoute[];
}

const RECOMMENDATION_TONE = { free: 'free', exteriorOnly: 'exterior', pay: 'paid' } as const;

/** By car, arriving and leaving happen at the accommodation, so they show its house. */
function getMarker(trip: Trip, stop: ItineraryStop): MapMarker {
  if (isAirportStop(trip, stop)) {
    return 'airport';
  }
  return stop.kind === 'activity' || stop.kind === 'meal' ? 'stop' : 'accommodation';
}

function getTone(trip: Trip, stop: ItineraryStop): MapPointTone {
  if (stop.kind === 'meal') {
    return 'meal';
  }
  if (isAirportStop(trip, stop)) {
    return 'airport';
  }
  const place = stop.kind === 'activity' ? findPlace(trip, stop.refId) : undefined;
  return place === undefined ? 'accommodation' : RECOMMENDATION_TONE[place.recommendation];
}

function isLunchStop(trip: Trip, stop: ItineraryStop, selections: MealSelections): boolean {
  return (
    stop.kind === 'meal' &&
    findRestaurant(trip, getSelectedMealOptionId(stop, selections))?.mealMoment === 'lunch'
  );
}

function getPointLink(params: { tripId: string; date: IsoDate; stop: ItineraryStop }): string {
  const { tripId, date, stop } = params;
  if (stop.kind === 'activity') {
    return routes.place(tripId, stop.refId);
  }
  return stop.kind === 'meal' ? routes.meal(tripId, getStopId(stop)) : routes.day(tripId, date);
}

interface DayMapParams {
  readonly trip: Trip;
  readonly tripId: string;
  readonly date: IsoDate;
  readonly selections: MealSelections;
}

function buildStopPoints({ trip, tripId, date, selections }: DayMapParams): MapPoint[] {
  const points: MapPoint[] = [];
  let stopCount = 0;
  for (const stop of getStopsOfDate(trip, date)) {
    const coordinates = getStopCoordinates(trip, stop, selections);
    const placeQuery = getStopPlaceQuery(trip, stop, selections);
    if (coordinates !== undefined && placeQuery !== undefined) {
      const marker = getMarker(trip, stop);
      stopCount += marker === 'stop' ? 1 : 0;
      points.push({
        pointId: getStopId(stop),
        marker,
        order: marker === 'stop' ? stopCount : undefined,
        title: marker === 'accommodation' ? es.map.accommodation : stop.title,
        time: formatTimeOfDay(stop.startTime),
        tone: getTone(trip, stop),
        coordinates,
        placeQuery,
        link: getPointLink({ tripId, date, stop }),
        isLunch: isLunchStop(trip, stop, selections),
      });
    }
  }
  return points;
}

function buildAccommodationPoint(params: DayMapParams, end: 'start' | 'end'): MapPoint {
  const { overview } = params.trip;
  return {
    pointId: `accommodation-${end}`,
    marker: 'accommodation',
    order: undefined,
    title: es.map.accommodation,
    time: undefined,
    tone: 'accommodation',
    coordinates: overview.accommodationCoordinates,
    placeQuery: buildAddressQuery(overview.accommodationAddress, overview.destination),
    link: routes.summary(params.tripId),
    isLunch: false,
  };
}

/**
 * The day's stops between its two ends: it leaves from the accommodation
 * (or, when flying, the airport on arrival) and goes back to it (or to the
 * airport on departure), so the map shows how far the day's route is from
 * where one sleeps. Arriving or leaving by car is already at the accommodation.
 */
function buildPoints(params: DayMapParams): MapPoint[] {
  const stops = getStopsOfDate(params.trip, params.date);
  const points = buildStopPoints(params);
  if (points.length === 0) {
    return points;
  }
  const startsAtAnEnd = stops[0]?.kind === 'arrival' || stops[0]?.kind === 'accommodation';
  const lastKind = stops.at(-1)?.kind;
  const endsAtAnEnd = lastKind === 'departure' || lastKind === 'accommodation';
  return [
    ...(startsAtAnEnd ? [] : [buildAccommodationPoint(params, 'start')]),
    ...points,
    ...(endsAtAnEnd ? [] : [buildAccommodationPoint(params, 'end')]),
  ];
}

function buildRoute(kind: DayRouteKind, points: readonly MapPoint[]): DayRoute | undefined {
  const first = points.at(0);
  const last = points.at(-1);
  if (first === undefined || last === undefined || points.length < 2) {
    return undefined;
  }
  return {
    kind,
    label: es.map.routes[kind],
    description: canBuildGoogleMapsRoute(points.length)
      ? es.map.routeStops(first.title, last.title, points.length)
      : es.map.routeTooLong(MAXIMUM_STOPS_PER_ROUTE_URL),
    url: buildGoogleMapsRouteUrl(
      points.map((point) => point.placeQuery),
      'walking',
    ),
  };
}

/**
 * Morning (start to lunch), afternoon (lunch to the end) and the whole day.
 * Lunch belongs to both halves, so the afternoon starts where the morning ends.
 * The routes are walked, so the airport legs are left out of them.
 */
function buildDayRoutes(mapPoints: readonly MapPoint[]): DayRoute[] {
  const points = mapPoints.filter((point) => point.marker !== 'airport');
  const lunchIndex = points.findIndex((point) => point.isLunch);
  const hasHalves = lunchIndex > 0 && lunchIndex < points.length - 1;
  const candidates = [
    hasHalves ? buildRoute('morning', points.slice(0, lunchIndex + 1)) : undefined,
    hasHalves ? buildRoute('afternoon', points.slice(lunchIndex)) : undefined,
    buildRoute('fullDay', points),
  ];
  return candidates.filter((route) => route !== undefined);
}

/** The located stops of a day, numbered in visiting order, and the Google Maps routes through them. */
export function buildDayMapView(params: DayMapParams): DayMapView {
  const { trip, tripId } = params;
  const points = buildPoints(params);
  const tabs = listIsoDatesBetween(trip.overview.startDate, trip.overview.endDate).map(
    (tripDate, index) => ({
      to: routes.map(tripId, tripDate),
      label: es.day.tabLabel(index + 1),
      detail: formatShortDate(tripDate),
    }),
  );
  return { tabs, points, routes: buildDayRoutes(points) };
}
