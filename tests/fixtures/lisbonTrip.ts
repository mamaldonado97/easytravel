import type { Trip } from '../../src/domain/trip';
import { validateImportText } from '../../src/features/import';
import { loadFixture, VALID_LISBON_FIXTURE } from './loadFixture';

export const lisbonText = loadFixture(VALID_LISBON_FIXTURE);

/** The valid Lisbon fixture, parsed. */
export function loadLisbonTrip(): Trip {
  const trip = validateImportText(lisbonText).trip;
  if (trip === undefined) {
    throw new Error('The valid Lisbon fixture no longer validates');
  }
  return trip;
}

/** A moment given as Lisbon wall-clock time (Lisbon is UTC+0 in December). */
export function atLisbonTime(dateTime: string): Date {
  return new Date(`${dateTime}:00Z`);
}
