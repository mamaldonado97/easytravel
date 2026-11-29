import { formatTimeOfDay, listIsoDatesBetween, type IsoDate } from '../../../domain/schedule';
import {
  buildGoogleMapsRouteUrl,
  canBuildGoogleMapsRoute,
  MAXIMUM_STOPS_PER_ROUTE_URL,
} from '../../../domain/routing';
import {
  findPlace,
  findRestaurant,
  getSelectedMealOptionId,
  getStopCoordinates,
  getStopId,
  getStopPlaceQuery,
  getStopsOfDate,
  type Coordinates,
  type ItineraryStop,
  type MealSelections,
  type Trip,
} from '../../../domain/trip';
import { es, formatShortDate } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import type { TabLink } from '../../../shared/ui';

/** Marker colour group, matching the tag colours of the Day screen. */
export type MapPointTone = 'free' | 'exterior' | 'paid' | 'meal' | 'accommodation';

export interface MapPoint {
  readonly stopId: string;
  readonly order: number;
  readonly title: string;
  readonly time: string;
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

function getTone(trip: Trip, stop: ItineraryStop): MapPointTone {
  if (stop.kind === 'meal') {
    return 'meal';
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

function buildPoints({ trip, tripId, date, selections }: DayMapParams): MapPoint[] {
  const points: MapPoint[] = [];
  for (const stop of getStopsOfDate(trip, date)) {
    const coordinates = getStopCoordinates(trip, stop, selections);
    const placeQuery = getStopPlaceQuery(trip, stop, selections);
    if (coordinates !== undefined && placeQuery !== undefined) {
      points.push({
        stopId: getStopId(stop),
        order: points.length + 1,
        title: stop.title,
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
 */
function buildDayRoutes(points: readonly MapPoint[]): DayRoute[] {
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
