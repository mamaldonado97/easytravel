import type { ShareRole, StoredTrip, Trip, TripRepository } from '../../src/domain/trip';
import type { AccountUser } from '../../src/infrastructure/firebase';
import { fail, succeed } from '../../src/shared/lib';

interface CloudTrip {
  readonly ownerId: string;
  readonly ownerEmail: string;
  readonly sourceText: string;
  mealSelections: Record<string, string>;
  updatedAt: string;
  /** Email → role, as the `members` subcollection. */
  readonly members: Map<string, ShareRole>;
  /** uid → visited stops, as the `userState` subcollection. */
  readonly visitedStopIds: Map<string, string[]>;
}

const FIXED_TIMESTAMP = '2026-11-29T10:00:00.000Z';

/**
 * Firestore in memory, with the same access rules as firestore.rules: each
 * user sees the trips they own and those shared with them.
 */
export class FakeCloud {
  readonly trips = new Map<string, CloudTrip>();
  private readonly listeners = new Map<string, Set<() => void>>();
  private nextTripNumber = 1;

  createRepository(user: AccountUser, parseTrip: (sourceText: string) => Trip | undefined) {
    return createFakeCloudRepository({ cloud: this, user, parseTrip });
  }

  addTrip(tripId: string, trip: CloudTrip): void {
    this.trips.set(tripId, trip);
    this.notify(tripId);
  }

  createTripId(): string {
    const tripId = `cloud-trip-${String(this.nextTripNumber)}`;
    this.nextTripNumber += 1;
    return tripId;
  }

  /** As if someone else changed the trip: open screens hear about it. */
  changeElsewhere(tripId: string, change: (trip: CloudTrip) => void): void {
    const trip = this.trips.get(tripId);
    if (trip !== undefined) {
      change(trip);
      this.notify(tripId);
    }
  }

  listen(tripId: string, listener: () => void): () => void {
    const listeners = this.listeners.get(tripId) ?? new Set();
    listeners.add(listener);
    this.listeners.set(tripId, listeners);
    return () => listeners.delete(listener);
  }

  notify(tripId: string): void {
    this.listeners.get(tripId)?.forEach((listener) => {
      listener();
    });
  }
}

export function newCloudTrip(owner: AccountUser, sourceText: string): CloudTrip {
  return {
    ownerId: owner.uid,
    ownerEmail: owner.email,
    sourceText,
    mealSelections: {},
    updatedAt: FIXED_TIMESTAMP,
    members: new Map(),
    visitedStopIds: new Map(),
  };
}

function createFakeCloudRepository(params: {
  readonly cloud: FakeCloud;
  readonly user: AccountUser;
  readonly parseTrip: (sourceText: string) => Trip | undefined;
}): TripRepository {
  const { cloud, user, parseTrip } = params;

  function roleOf(trip: CloudTrip): 'owner' | ShareRole | undefined {
    return trip.ownerId === user.uid ? 'owner' : trip.members.get(user.email);
  }

  function read(tripId: string): StoredTrip | undefined {
    const cloudTrip = cloud.trips.get(tripId);
    const role = cloudTrip === undefined ? undefined : roleOf(cloudTrip);
    const trip = cloudTrip === undefined ? undefined : parseTrip(cloudTrip.sourceText);
    if (cloudTrip === undefined || role === undefined || trip === undefined) {
      return undefined;
    }
    return {
      tripId,
      trip,
      sourceText: cloudTrip.sourceText,
      mealSelections: { ...cloudTrip.mealSelections },
      visitedStopIds: [...(cloudTrip.visitedStopIds.get(user.uid) ?? [])],
      savedAt: cloudTrip.updatedAt,
      storage: { kind: 'cloud', role, ownerEmail: cloudTrip.ownerEmail },
    };
  }

  function listTrips() {
    return [...cloud.trips.keys()].map(read).filter((storedTrip) => storedTrip !== undefined);
  }

  return {
    listTrips: () => Promise.resolve(listTrips()),
    getTrip: (tripId) => Promise.resolve(read(tripId)),
    saveTrip: (sourceText) => {
      if (parseTrip(sourceText) === undefined) {
        return Promise.resolve(fail('invalidTrip'));
      }
      const tripId = cloud.createTripId();
      cloud.addTrip(tripId, newCloudTrip(user, sourceText));
      const storedTrip = read(tripId);
      return Promise.resolve(storedTrip === undefined ? fail('invalidTrip') : succeed(storedTrip));
    },
    deleteTrip: (tripId) => {
      const trip = cloud.trips.get(tripId);
      if (trip !== undefined && roleOf(trip) === 'owner') {
        cloud.trips.delete(tripId);
      } else {
        trip?.members.delete(user.email);
      }
      cloud.notify(tripId);
      return Promise.resolve();
    },
    selectMealOption: ({ tripId, stopId, restaurantId }) => {
      const trip = cloud.trips.get(tripId);
      const role = trip === undefined ? undefined : roleOf(trip);
      if (trip !== undefined && (role === 'owner' || role === 'writer')) {
        trip.mealSelections[stopId] = restaurantId;
        cloud.notify(tripId);
      }
      return Promise.resolve();
    },
    setStopVisited: ({ tripId, stopId, isVisited }) => {
      const trip = cloud.trips.get(tripId);
      if (trip !== undefined && roleOf(trip) !== undefined) {
        const others = (trip.visitedStopIds.get(user.uid) ?? []).filter((id) => id !== stopId);
        trip.visitedStopIds.set(user.uid, isVisited ? [...others, stopId] : others);
        cloud.notify(tripId);
      }
      return Promise.resolve();
    },
    syncTrip: (tripId) => {
      const storedTrip = read(tripId);
      return Promise.resolve(storedTrip === undefined ? fail('notFound') : succeed(storedTrip));
    },
    discoverTrips: () => Promise.resolve(succeed(listTrips())),
    subscribeToTrip: (tripId, onChange) =>
      cloud.listen(tripId, () => {
        onChange(read(tripId));
      }),
    openSharedTrip: () => Promise.resolve(fail('googleUnavailable')),
    shareTrip: () => Promise.resolve(fail('notInGoogleSheet')),
    listTripShares: () => Promise.resolve(fail('notInGoogleSheet')),
  };
}
