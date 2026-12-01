import type { Trip } from '../../src/domain/trip';
import { buildTripDocumentText, parseStoredTrip } from '../../src/features/import';
import { loadV4GuideEntries, loadV4Plan, loadV4RequestValue } from './v4Fixture';

/** The Lisbon trip as the app saves it (`sourceText`): form, plan and guide. */
export const lisbonText = buildTripDocumentText({
  request: loadV4RequestValue(),
  plan: loadV4Plan(),
  guide: loadV4GuideEntries(),
});

/** The Lisbon trip, parsed. */
export function loadLisbonTrip(): Trip {
  const trip = parseStoredTrip(lisbonText);
  if (trip === undefined) {
    throw new Error('The Lisbon fixture no longer validates');
  }
  return trip;
}

/** A moment given as Lisbon wall-clock time (Lisbon is UTC+0 in December). */
export function atLisbonTime(dateTime: string): Date {
  return new Date(`${dateTime}:00Z`);
}
