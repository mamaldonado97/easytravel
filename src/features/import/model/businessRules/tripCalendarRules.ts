import {
  addDaysToIsoDate,
  getWeekdayOfIsoDate,
  listIsoDatesBetween,
} from '../../../../domain/schedule';
import type { Trip } from '../../../../domain/trip';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';

const { messages, expected, weekdays } = es.importValidation;

function checkTripDates(trip: Trip): ValidationIssue[] {
  const { meta, overview } = trip;
  const tripDates = expected.tripDates(overview.startDate, overview.endDate);
  if (overview.endDate < overview.startDate) {
    return [
      createIssue({
        code: 'TRIP_DATES_INCONSISTENT',
        section: 'viaje',
        rowNumber: 1,
        column: 'fecha_fin',
        receivedValue: overview.endDate,
        message: messages.tripDatesInverted,
      }),
    ];
  }
  const doesMetaMatch =
    meta.startDate === overview.startDate &&
    meta.endDate === overview.endDate &&
    meta.destination === overview.destination;
  if (doesMetaMatch) {
    return [];
  }
  return [
    createIssue({
      code: 'TRIP_DATES_INCONSISTENT',
      section: 'meta',
      rowNumber: 1,
      receivedValue: `${meta.destination}, ${expected.tripDates(meta.startDate, meta.endDate)}`,
      expectedDescription: `${overview.destination}, ${tripDates}`,
      message: messages.tripDatesDiffer,
    }),
  ];
}

function checkDaysTable(trip: Trip): ValidationIssue[] {
  const tripDates = listIsoDatesBetween(trip.overview.startDate, trip.overview.endDate);
  const issues: ValidationIssue[] = [];
  const seenDates = new Set<string>();
  trip.days.forEach((day, index) => {
    const location = { section: 'dias', rowNumber: index + 1, column: 'fecha' } as const;
    if (seenDates.has(day.date) || !tripDates.includes(day.date)) {
      issues.push(
        createIssue({
          ...location,
          code: 'DAYS_TABLE_DATES_MISMATCH',
          receivedValue: day.date,
          message: messages.dayUnexpected(day.date),
        }),
      );
    }
    seenDates.add(day.date);
    const actualWeekday = weekdays[getWeekdayOfIsoDate(day.date)];
    if (actualWeekday !== weekdays[day.weekday]) {
      issues.push(
        createIssue({
          ...location,
          code: 'WEEKDAY_MISMATCH',
          column: 'dia_semana',
          receivedValue: weekdays[day.weekday],
          expectedDescription: actualWeekday,
          message: messages.weekdayMismatch(day.date, actualWeekday),
        }),
      );
    }
  });
  for (const date of tripDates.filter((tripDate) => !seenDates.has(tripDate))) {
    issues.push(
      createIssue({
        code: 'DAYS_TABLE_DATES_MISMATCH',
        section: 'dias',
        expectedDescription: date,
        message: messages.dayMissing(date),
      }),
    );
  }
  return issues;
}

function checkItineraryCalendar(trip: Trip): ValidationIssue[] {
  const { startDate, endDate } = trip.overview;
  const issues: ValidationIssue[] = [];
  trip.itinerary.forEach((stop, index) => {
    const location = { section: 'itinerario', rowNumber: index + 1 } as const;
    if (stop.date < startDate || stop.date > endDate) {
      issues.push(
        createIssue({
          ...location,
          code: 'ITINERARY_DATE_OUTSIDE_TRIP',
          column: 'fecha',
          receivedValue: stop.date,
          expectedDescription: expected.tripDates(startDate, endDate),
          message: messages.itineraryDateOutsideTrip(stop.date),
        }),
      );
    }
    const expectedDate = addDaysToIsoDate(startDate, stop.dayNumber - 1);
    const isWithinTrip = stop.date >= startDate && stop.date <= endDate;
    // A date outside the trip is already reported; flagging its day number too would be noise.
    if (isWithinTrip && stop.date !== expectedDate) {
      issues.push(
        createIssue({
          ...location,
          code: 'DAY_NUMBER_DATE_MISMATCH',
          column: 'dia',
          receivedValue: String(stop.dayNumber),
          expectedDescription: expectedDate,
          message: messages.dayNumberDateMismatch(stop.dayNumber, expectedDate),
        }),
      );
    }
  });
  return issues;
}

function createStopOrderIssue(
  rowNumber: number,
  column: 'dia' | 'orden',
  details: {
    readonly receivedValue: number;
    readonly expectedOrder: number;
  },
): ValidationIssue {
  return createIssue({
    code: 'STOP_ORDER_SEQUENCE_INVALID',
    section: 'itinerario',
    rowNumber,
    column,
    receivedValue: String(details.receivedValue),
    expectedDescription: expected.chronologicalOrder(details.expectedOrder),
    message: messages.stopOrderSequenceInvalid(details.expectedOrder),
  });
}

/** Days never go backwards, and `orden` restarts at 1 and grows by one each day. */
function checkStopOrder(trip: Trip): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  let currentDayNumber = 0;
  let expectedOrder = 1;
  trip.itinerary.forEach((stop, index) => {
    const rowNumber = index + 1;
    if (stop.dayNumber < currentDayNumber) {
      issues.push(
        createStopOrderIssue(rowNumber, 'dia', { receivedValue: stop.dayNumber, expectedOrder }),
      );
      return;
    }
    if (stop.dayNumber > currentDayNumber) {
      currentDayNumber = stop.dayNumber;
      expectedOrder = 1;
    }
    if (stop.order !== expectedOrder) {
      issues.push(
        createStopOrderIssue(rowNumber, 'orden', { receivedValue: stop.order, expectedOrder }),
      );
    }
    expectedOrder += 1;
  });
  return issues;
}

/** Dates of meta, viaje, dias and the itinerary agree with each other. */
export function validateTripCalendar(trip: Trip): ValidationIssue[] {
  return [
    ...checkTripDates(trip),
    ...checkDaysTable(trip),
    ...checkItineraryCalendar(trip),
    ...checkStopOrder(trip),
  ];
}
