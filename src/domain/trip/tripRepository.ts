import type { Result } from '../../shared/lib';
import type { MealSelections } from './itineraryQueries';
import type { Trip } from './trip';

/** A trip as the app keeps it: the parsed data plus what the traveller chose. */
export interface StoredTrip {
  readonly tripId: string;
  readonly trip: Trip;
  readonly mealSelections: MealSelections;
  /** Stops the traveller ticked off as visited, by `paradaId`. */
  readonly visitedStopIds: readonly string[];
  /** ISO timestamp of the last time this copy was saved or synchronised. */
  readonly savedAt: string;
}

export type SaveTripFailure = 'invalidTrip';

export interface MealSelectionChange {
  readonly tripId: string;
  readonly stopId: string;
  readonly restaurantId: string;
}

export interface StopVisitChange {
  readonly tripId: string;
  readonly stopId: string;
  readonly isVisited: boolean;
}

/**
 * Where trips live. Phase 2 keeps them on the device; phase 3 adds a Google
 * Sheets implementation behind the same interface.
 */
export interface TripRepository {
  listTrips(): Promise<StoredTrip[]>;
  getTrip(tripId: string): Promise<StoredTrip | undefined>;
  /** Saves a validated prompt output as a new trip. */
  saveTrip(sourceText: string): Promise<Result<StoredTrip, SaveTripFailure>>;
  deleteTrip(tripId: string): Promise<void>;
  selectMealOption(change: MealSelectionChange): Promise<void>;
  setStopVisited(change: StopVisitChange): Promise<void>;
}
