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
    }
  | {
      readonly kind: 'googleSheet';
      readonly spreadsheetId: string;
      readonly spreadsheetUrl: string;
      /** ISO timestamp of the last successful read of the Sheet. */
      readonly lastSyncedAt: string | undefined;
      /** Meal choices made on this device that the Sheet has not received yet. */
      readonly pendingChangeCount: number;
      /**
       * The Sheet as last read, when it no longer validates (someone broke it
       * by hand). The trip shown is still the last valid version.
       */
      readonly invalidSheetText: string | undefined;
      /** Whether anyone besides the owner has access to the Sheet. */
      readonly isShared: boolean;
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

export type TripDestination = 'device' | 'googleSheet';

export type TripSyncFailure =
  'googleUnavailable' | 'notConnected' | 'offline' | 'notFound' | 'forbidden' | 'googleError';

export type SaveTripFailure = 'invalidTrip' | TripSyncFailure;

export type OpenSharedTripFailure = 'invalidTrip' | TripSyncFailure;

/** Reader can only look; writer can also change the trip (e.g. choose meals). */
export type ShareRole = 'reader' | 'writer';

export interface TripShare {
  readonly emailAddress: string;
  readonly displayName: string | undefined;
  readonly role: 'owner' | ShareRole | 'other';
}

export type ShareTripFailure = 'invalidEmail' | 'notInGoogleSheet' | TripSyncFailure;

export interface ShareTripRequest {
  readonly tripId: string;
  readonly emailAddress: string;
  readonly role: ShareRole;
}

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
 * Where trips live. Reads always answer from this device straight away;
 * `syncTrip` and `discoverTrips` talk to Google when there is a connection.
 */
export interface TripRepository {
  listTrips(): Promise<StoredTrip[]>;
  getTrip(tripId: string): Promise<StoredTrip | undefined>;
  /** Saves a validated prompt output as a new trip, on this device or as a new Google Sheet. */
  saveTrip(
    sourceText: string,
    destination: TripDestination,
  ): Promise<Result<StoredTrip, SaveTripFailure>>;
  /** Forgets the trip on this device. A Google Sheet is left untouched in Drive. */
  deleteTrip(tripId: string): Promise<void>;
  /** Saved on the device at once; for a Sheet trip it is sent on the next sync. */
  selectMealOption(change: MealSelectionChange): Promise<void>;
  setStopVisited(change: StopVisitChange): Promise<void>;
  /** Sends pending changes to the trip's Sheet and reads it back. Device trips succeed untouched. */
  syncTrip(tripId: string): Promise<Result<StoredTrip, TripSyncFailure>>;
  /** Finds trip Sheets in Drive that this device does not have yet, and caches them. */
  discoverTrips(): Promise<Result<StoredTrip[], TripSyncFailure>>;
  /** Reads and caches a Sheet the user has just chosen in Google Picker. */
  openSharedTrip(spreadsheetId: string): Promise<Result<StoredTrip, OpenSharedTripFailure>>;
  /**
   * Calls `onChange` whenever the trip changes elsewhere (another device, a
   * member of the trip), with `undefined` if it stops being available.
   * Only repositories with live data offer it.
   */
  subscribeToTrip?(
    tripId: string,
    onChange: (storedTrip: StoredTrip | undefined) => void,
  ): () => void;
  /** Gives someone access to the trip's Sheet; Google emails them the link. */
  shareTrip(request: ShareTripRequest): Promise<Result<void, ShareTripFailure>>;
  listTripShares(tripId: string): Promise<Result<TripShare[], ShareTripFailure>>;
}
