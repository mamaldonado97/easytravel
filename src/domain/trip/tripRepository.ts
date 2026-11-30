import type { Result } from '../../shared/lib';
import type { MealSelections } from './itineraryQueries';
import type { Trip } from './trip';

/** Where a trip lives besides this device's cache. */
export type TripStorage =
  | { readonly kind: 'device' }
  | {
      /** In the user's Wayze account (Firestore), possibly shared with others. */
      readonly kind: 'cloud';
      /** What the signed-in user can do with it. */
      readonly role: 'owner' | ShareRole;
      readonly ownerEmail: string;
    };

/** A trip as the app keeps it: the parsed data plus what the traveller chose. */
export interface StoredTrip {
  readonly tripId: string;
  readonly trip: Trip;
  /** The prompt output the trip was read from, as validated. */
  readonly sourceText: string;
  readonly mealSelections: MealSelections;
  /** Stops the traveller ticked off as visited, by `paradaId`. Private to each person. */
  readonly visitedStopIds: readonly string[];
  /** ISO timestamp of the last time this copy was saved or synchronised. */
  readonly savedAt: string;
  readonly storage: TripStorage;
}

export type SaveTripFailure = 'invalidTrip';

/** Reader can only look; writer can also change the trip (e.g. choose meals). */
export type ShareRole = 'reader' | 'writer';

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
 * Where trips live: this device, or the signed-in user's account. Reads
 * answer from this device straight away, also offline.
 */
export interface TripRepository {
  listTrips(): Promise<StoredTrip[]>;
  getTrip(tripId: string): Promise<StoredTrip | undefined>;
  /** Saves a validated prompt output as a new trip. */
  saveTrip(sourceText: string): Promise<Result<StoredTrip, SaveTripFailure>>;
  /** Deletes the trip; someone it is shared with only leaves it. */
  deleteTrip(tripId: string): Promise<void>;
  selectMealOption(change: MealSelectionChange): Promise<void>;
  setStopVisited(change: StopVisitChange): Promise<void>;
  /**
   * Calls `onChange` whenever the trip changes elsewhere (another device, a
   * member of the trip), with `undefined` if it stops being available.
   * Only repositories with live data offer it.
   */
  subscribeToTrip?(
    tripId: string,
    onChange: (storedTrip: StoredTrip | undefined) => void,
  ): () => void;
}

/** Whether this person may choose meals (shared with everyone on the trip). */
export function canChooseMeals(storage: TripStorage): boolean {
  return storage.kind === 'device' || storage.role !== 'reader';
}
