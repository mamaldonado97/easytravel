import type { StoredTrip, Trip, TripRepository } from '../../domain/trip';
import { fail, succeed } from '../../shared/lib';
import { storedTripRecordSchema, type EasyTravelDatabase, type StoredTripRecord } from './database';

export interface LocalTripRepositoryDependencies {
  readonly database: EasyTravelDatabase;
  /**
   * Turns a prompt output into a trip, or `undefined` if it has errors.
   * Injected so that storage does not depend on the import feature.
   */
  readonly parseTrip: (sourceText: string) => Trip | undefined;
  readonly createTripId?: () => string;
}

/**
 * Trips kept only on this device. The prompt output is stored as text and
 * validated again on every read, as a trip read from a Sheet will be.
 */
export function createLocalTripRepository(
  dependencies: LocalTripRepositoryDependencies,
): TripRepository {
  const { database, parseTrip } = dependencies;
  const createTripId = dependencies.createTripId ?? (() => crypto.randomUUID());

  function toStoredTrip(row: unknown): StoredTrip | undefined {
    const record = storedTripRecordSchema.safeParse(row);
    if (!record.success) {
      return undefined;
    }
    const trip = parseTrip(record.data.sourceText);
    return trip === undefined
      ? undefined
      : {
          tripId: record.data.tripId,
          trip,
          mealSelections: record.data.mealSelections,
          visitedStopIds: record.data.visitedStopIds,
          savedAt: record.data.savedAt,
        };
  }

  async function readRecord(tripId: string): Promise<StoredTripRecord | undefined> {
    const record = storedTripRecordSchema.safeParse(await database.trips.get(tripId));
    return record.success ? record.data : undefined;
  }

  return {
    listTrips: async () => {
      const rows = await database.trips.toArray();
      return rows
        .map(toStoredTrip)
        .filter((storedTrip) => storedTrip !== undefined)
        .sort((first, second) =>
          first.trip.overview.startDate.localeCompare(second.trip.overview.startDate),
        );
    },
    getTrip: async (tripId) => toStoredTrip(await database.trips.get(tripId)),
    saveTrip: async (sourceText) => {
      const trip = parseTrip(sourceText);
      if (trip === undefined) {
        return fail('invalidTrip');
      }
      const record: StoredTripRecord = {
        tripId: createTripId(),
        sourceText,
        mealSelections: {},
        visitedStopIds: [],
        savedAt: new Date().toISOString(),
      };
      await database.trips.put(record);
      return succeed({
        tripId: record.tripId,
        trip,
        mealSelections: {},
        visitedStopIds: [],
        savedAt: record.savedAt,
      });
    },
    deleteTrip: async (tripId) => {
      await database.trips.delete(tripId);
    },
    selectMealOption: async ({ tripId, stopId, restaurantId }) => {
      const record = await readRecord(tripId);
      if (record === undefined) {
        return;
      }
      await database.trips.put({
        ...record,
        mealSelections: { ...record.mealSelections, [stopId]: restaurantId },
      });
    },
    setStopVisited: async ({ tripId, stopId, isVisited }) => {
      const record = await readRecord(tripId);
      if (record === undefined) {
        return;
      }
      const otherStopIds = record.visitedStopIds.filter((visitedId) => visitedId !== stopId);
      await database.trips.put({
        ...record,
        visitedStopIds: isVisited ? [...otherStopIds, stopId] : otherStopIds,
      });
    },
  };
}
