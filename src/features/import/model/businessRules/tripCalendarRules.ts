import { listIsoDatesBetween } from '../../../../domain/schedule';
import type { Trip } from '../../../../domain/trip';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';

const { messages } = es.importValidation;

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

/** `dias` has exactly one entry per trip date: no date missing, repeated or outside the trip. */
export function validateTripCalendar(trip: Trip): ValidationIssue[] {
  return checkDaysTable(trip);
}
