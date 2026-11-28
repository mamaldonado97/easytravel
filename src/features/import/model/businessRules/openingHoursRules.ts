import {
  addDaysToIsoDate,
  formatTimeOfDay,
  getVisitOpeningStatus,
  listIsoDatesBetween,
  MINUTES_PER_DAY,
  type IsoDate,
  type VisitInterval,
  type VisitOpeningStatus,
} from '../../../../domain/schedule';
import type { Trip, VerifiedLocation } from '../../../../domain/trip';
import type { SectionName } from '../../../../schema';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import type { RowedTimelineEntry } from './itineraryTimeline';

const { messages, expected } = es.importValidation;
const OPENING_HOURS_COLUMN = 'horario_dias_viaje';

interface LocatedRows {
  readonly sectionName: SectionName;
  readonly locations: readonly VerifiedLocation[];
}

function checkCoveredDates(rows: LocatedRows, tripDates: readonly IsoDate[]): ValidationIssue[] {
  return rows.locations.flatMap((location, index) => {
    if (location.openingHours === undefined) {
      return [];
    }
    const listedDates = location.openingHours.map((entry) => entry.date);
    const missingDates = tripDates.filter((date) => !listedDates.includes(date));
    const extraDates = listedDates.filter((date) => !tripDates.includes(date));
    if (missingDates.length === 0 && extraDates.length === 0) {
      return [];
    }
    return [
      createIssue({
        code: 'OPENING_HOURS_DATES_MISMATCH',
        section: rows.sectionName,
        rowNumber: index + 1,
        column: OPENING_HOURS_COLUMN,
        receivedValue: listedDates.join(', '),
        expectedDescription: expected.allDatesOnce(tripDates),
        message: messages.openingHoursDatesMismatch(missingDates, extraDates),
      }),
    ];
  });
}

/** A visit past midnight can be covered by the night interval of its day or by the next day. */
function getBestOpeningStatus(location: VerifiedLocation, visit: VisitInterval) {
  const openingHours = location.openingHours ?? [];
  const status = getVisitOpeningStatus(openingHours, visit);
  if (status === 'open' || visit.startMinutes < MINUTES_PER_DAY) {
    return status;
  }
  const nextDayStatus = getVisitOpeningStatus(openingHours, {
    date: addDaysToIsoDate(visit.date, 1),
    startMinutes: visit.startMinutes - MINUTES_PER_DAY,
    endMinutes: visit.endMinutes - MINUTES_PER_DAY,
  });
  return nextDayStatus === 'open' ? nextDayStatus : status;
}

function createOpeningIssue(params: {
  readonly entry: RowedTimelineEntry;
  readonly location: VerifiedLocation;
  readonly status: VisitOpeningStatus;
}): ValidationIssue | undefined {
  const { stop, rowNumber } = params.entry.stop;
  const column = stop.kind === 'meal' ? 'opciones_ids' : 'ref_id';
  const visitTimes = `${formatTimeOfDay(params.entry.startMinutes)}-${formatTimeOfDay(params.entry.endMinutes)}`;
  const location = {
    section: 'itinerario',
    rowNumber,
    column,
    receivedValue: params.location.id,
  } as const;
  if (params.status === 'closedAllDay') {
    return createIssue({
      ...location,
      code: 'CLOSED_ON_DATE',
      message: messages.closedOnDate(params.location.name, stop.date),
    });
  }
  if (params.status === 'outsideOpeningHours') {
    return createIssue({
      ...location,
      code: 'OUTSIDE_OPENING_HOURS',
      message: messages.outsideOpeningHours(params.location.name, stop.date, visitTimes),
    });
  }
  // 'unknownDate' is already reported as OPENING_HOURS_DATES_MISMATCH.
  return undefined;
}

function findVisitedLocations(trip: Trip, entry: RowedTimelineEntry): VerifiedLocation[] {
  const { stop } = entry.stop;
  if (stop.kind === 'activity') {
    return trip.places.filter((place) => place.id === stop.refId);
  }
  if (stop.kind === 'meal') {
    // Every option has to be open: the traveller may pick any of the three.
    return trip.restaurants.filter((restaurant) => stop.mealOptionIds.includes(restaurant.id));
  }
  return [];
}

function checkVisits(trip: Trip, timelines: readonly (readonly RowedTimelineEntry[])[]) {
  return timelines.flat().flatMap((entry) =>
    findVisitedLocations(trip, entry).flatMap((location) => {
      if (location.openingHours === undefined) {
        return [];
      }
      const status = getBestOpeningStatus(location, {
        date: entry.stop.stop.date,
        startMinutes: entry.startMinutes,
        endMinutes: entry.endMinutes,
      });
      const issue = createOpeningIssue({ entry, location, status });
      return issue === undefined ? [] : [issue];
    }),
  );
}

/** Opening hours cover every trip date, and no visit or meal falls when the place is closed. */
export function validateOpeningHours(
  trip: Trip,
  timelines: readonly (readonly RowedTimelineEntry[])[],
): ValidationIssue[] {
  const tripDates = listIsoDatesBetween(trip.overview.startDate, trip.overview.endDate);
  return [
    ...checkCoveredDates({ sectionName: 'lugares', locations: trip.places }, tripDates),
    ...checkCoveredDates({ sectionName: 'restaurantes', locations: trip.restaurants }, tripDates),
    ...checkVisits(trip, timelines),
  ];
}
