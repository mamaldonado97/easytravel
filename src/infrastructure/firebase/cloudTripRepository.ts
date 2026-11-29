import {
  arrayRemove,
  arrayUnion,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase/firestore';
import { z } from 'zod';
import type { ShareRole, StoredTrip, Trip, TripRepository } from '../../domain/trip';
import { fail, succeed } from '../../shared/lib';
import type { AccountUser } from './accountSession';

const TRIPS = 'trips';
const MEMBERS = 'members';
const USER_STATE = 'userState';

/** A trip document, as firestore.rules allows it to be written. */
const tripDocumentSchema = z.object({
  ownerId: z.string(),
  ownerEmail: z.string(),
  title: z.string(),
  sourceText: z.string(),
  mealSelections: z.record(z.string(), z.string()).default({}),
  updatedAt: z.string(),
});
type TripDocument = z.infer<typeof tripDocumentSchema>;

const memberDocumentSchema = z.object({ role: z.enum(['reader', 'writer']), tripId: z.string() });
const userStateSchema = z.object({ visitedStopIds: z.array(z.string()).default([]) });

export interface CloudTripRepositoryDependencies {
  readonly firestore: Firestore;
  readonly user: AccountUser;
  /** Turns a prompt output into a trip, or `undefined` if it has errors (the import validator). */
  readonly parseTrip: (sourceText: string) => Trip | undefined;
  readonly createTripId?: () => string;
  readonly now?: () => Date;
  /** Writes are confirmed by Firestore later (or once back online); failures end up here. */
  readonly onWriteError?: (error: unknown) => void;
}

/**
 * Reads a document, falling back to the local cache when offline. `undefined`
 * if it does not exist, cannot be read, or is not cached.
 */
async function readDocument(reference: DocumentReference): Promise<DocumentSnapshot | undefined> {
  try {
    return await getDoc(reference);
  } catch {
    try {
      return await getDocFromCache(reference);
    } catch {
      return undefined;
    }
  }
}

/**
 * Trips in the user's Wayze account. Firestore keeps a copy on the device:
 * reads work offline and writes are queued until the connection returns, so
 * writes are not awaited (they would wait for the server while offline).
 * Who can read or change what is enforced by firestore.rules.
 */
export function createCloudTripRepository(
  dependencies: CloudTripRepositoryDependencies,
): TripRepository {
  const { firestore, user, parseTrip } = dependencies;
  const createTripId = dependencies.createTripId ?? (() => doc(collection(firestore, TRIPS)).id);
  const timestamp = () => (dependencies.now?.() ?? new Date()).toISOString();
  const reportWriteError = dependencies.onWriteError ?? (() => undefined);

  const tripReference = (tripId: string) => doc(firestore, TRIPS, tripId);
  const userStateReference = (tripId: string) =>
    doc(firestore, TRIPS, tripId, USER_STATE, user.uid);
  const myMemberReference = (tripId: string) => doc(firestore, TRIPS, tripId, MEMBERS, user.email);

  function queueWrite(write: Promise<unknown>): void {
    write.catch(reportWriteError);
  }

  async function readMyRole(
    tripId: string,
    document: TripDocument,
  ): Promise<'owner' | ShareRole | undefined> {
    if (document.ownerId === user.uid) {
      return 'owner';
    }
    const member = memberDocumentSchema.safeParse(
      (await readDocument(myMemberReference(tripId)))?.data(),
    );
    return member.success ? member.data.role : undefined;
  }

  function toStoredTrip(params: {
    tripId: string;
    document: TripDocument;
    role: 'owner' | ShareRole;
    visitedStopIds: readonly string[];
  }): StoredTrip | undefined {
    const trip = parseTrip(params.document.sourceText);
    return trip === undefined
      ? undefined
      : {
          tripId: params.tripId,
          trip,
          sourceText: params.document.sourceText,
          mealSelections: params.document.mealSelections,
          visitedStopIds: params.visitedStopIds,
          savedAt: params.document.updatedAt,
          storage: { kind: 'cloud', role: params.role, ownerEmail: params.document.ownerEmail },
        };
  }

  async function readTrip(
    tripId: string,
    withPrivateState: boolean,
  ): Promise<StoredTrip | undefined> {
    const parsed = tripDocumentSchema.safeParse(
      (await readDocument(tripReference(tripId)))?.data(),
    );
    if (!parsed.success) {
      return undefined;
    }
    const role = await readMyRole(tripId, parsed.data);
    if (role === undefined) {
      return undefined;
    }
    const state = withPrivateState
      ? userStateSchema.safeParse((await readDocument(userStateReference(tripId)))?.data())
      : undefined;
    return toStoredTrip({
      tripId,
      document: parsed.data,
      role,
      visitedStopIds: state?.success === true ? state.data.visitedStopIds : [],
    });
  }

  async function listTripIds(): Promise<string[]> {
    const [owned, sharedWithMe] = await Promise.all([
      getDocs(query(collection(firestore, TRIPS), where('ownerId', '==', user.uid))),
      getDocs(query(collectionGroup(firestore, MEMBERS), where('email', '==', user.email))),
    ]);
    const sharedIds = sharedWithMe.docs
      .map((member) => memberDocumentSchema.safeParse(member.data()))
      .filter((member) => member.success)
      .map((member) => member.data.tripId);
    return [...new Set([...owned.docs.map((trip) => trip.id), ...sharedIds])];
  }

  async function listTrips(): Promise<StoredTrip[]> {
    const tripIds = await listTripIds();
    const trips = await Promise.all(tripIds.map((tripId) => readTrip(tripId, false)));
    return trips
      .filter((storedTrip) => storedTrip !== undefined)
      .sort((first, second) =>
        first.trip.overview.startDate.localeCompare(second.trip.overview.startDate),
      );
  }

  return {
    listTrips,
    getTrip: (tripId) => readTrip(tripId, true),

    // Every trip of a signed-in user lives in the account, whatever the import screen asks for.
    saveTrip: (sourceText) => {
      const trip = parseTrip(sourceText);
      if (trip === undefined) {
        return Promise.resolve(fail('invalidTrip'));
      }
      const tripId = createTripId();
      const now = timestamp();
      const document = {
        ownerId: user.uid,
        ownerEmail: user.email,
        title: trip.overview.destination,
        destination: trip.overview.destination,
        startDate: trip.overview.startDate,
        endDate: trip.overview.endDate,
        schemaVersion: trip.meta.schemaVersion,
        sourceText,
        mealSelections: {},
        createdAt: now,
        updatedAt: now,
      };
      queueWrite(setDoc(tripReference(tripId), document));
      return Promise.resolve(
        succeed({
          tripId,
          trip,
          sourceText,
          mealSelections: {},
          visitedStopIds: [],
          savedAt: now,
          storage: { kind: 'cloud', role: 'owner', ownerEmail: user.email },
        }),
      );
    },

    // The owner deletes the trip for everyone; anyone else just leaves it.
    deleteTrip: async (tripId) => {
      const storedTrip = await readTrip(tripId, false);
      const isOwner = storedTrip?.storage.kind === 'cloud' && storedTrip.storage.role === 'owner';
      queueWrite(deleteDoc(userStateReference(tripId)));
      queueWrite(deleteDoc(isOwner ? tripReference(tripId) : myMemberReference(tripId)));
    },

    selectMealOption: ({ tripId, stopId, restaurantId }) => {
      queueWrite(
        updateDoc(tripReference(tripId), {
          [`mealSelections.${stopId}`]: restaurantId,
          updatedAt: timestamp(),
        }),
      );
      return Promise.resolve();
    },

    setStopVisited: ({ tripId, stopId, isVisited }) => {
      queueWrite(
        setDoc(
          userStateReference(tripId),
          { visitedStopIds: isVisited ? arrayUnion(stopId) : arrayRemove(stopId) },
          { merge: true },
        ),
      );
      return Promise.resolve();
    },

    syncTrip: async (tripId) => {
      const storedTrip = await readTrip(tripId, true);
      return storedTrip === undefined ? fail('notFound') : succeed(storedTrip);
    },

    discoverTrips: async () => succeed(await listTrips()),

    subscribeToTrip: (tripId, onChange) => {
      const refresh = () => {
        void readTrip(tripId, true).then(onChange);
      };
      const stopTrip = onSnapshot(tripReference(tripId), refresh, () => {
        onChange(undefined);
      });
      const stopState = onSnapshot(userStateReference(tripId), refresh, () => undefined);
      return () => {
        stopTrip();
        stopState();
      };
    },

    // Sharing an account trip arrives in step 4; Google Sheets sharing does not apply here.
    openSharedTrip: () => Promise.resolve(fail('googleUnavailable')),
    shareTrip: () => Promise.resolve(fail('notInGoogleSheet')),
    listTripShares: () => Promise.resolve(fail('notInGoogleSheet')),
  };
}
