import {
  isValidEmailAddress,
  type OpenSharedTripFailure,
  type ShareTripFailure,
  type StoredTrip,
  type Trip,
  type TripRepository,
  type TripStorage,
  type TripSyncFailure,
} from '../../domain/trip';
import { fail, succeed, type Result } from '../../shared/lib';
import { storedTripRecordSchema, type EasyTravelDatabase, type StoredTripRecord } from './database';
import {
  buildSpreadsheetUrl,
  createTripSpreadsheet,
  readSpreadsheetAsText,
  toSyncFailure,
  writeMealChoices,
  type GoogleGateways,
} from './sheetTripSync';

export interface TripRepositoryDependencies {
  readonly database: EasyTravelDatabase;
  /**
   * Turns a prompt output into a trip, or `undefined` if it has errors.
   * Injected so that storage does not depend on the import feature.
   */
  readonly parseTrip: (sourceText: string) => Trip | undefined;
  /** Absent when Google is not configured: then trips live on this device only. */
  readonly google?: GoogleGateways | undefined;
  readonly isOnline?: () => boolean;
  readonly createTripId?: () => string;
  readonly now?: () => Date;
}

function toStorage(record: StoredTripRecord): TripStorage {
  const { storage } = record;
  if (storage.kind === 'device') {
    return storage;
  }
  return {
    kind: 'googleSheet',
    spreadsheetId: storage.spreadsheetId,
    spreadsheetUrl: storage.spreadsheetUrl,
    lastSyncedAt: storage.lastSyncedAt,
    pendingChangeCount: Object.keys(record.mealSelections).length,
    invalidSheetText: storage.invalidSheetText,
    isShared: storage.isShared,
  };
}

/**
 * Trips on this device, optionally backed by a Google Sheet each. IndexedDB
 * keeps the prompt output (for Sheet trips, the last valid read of the Sheet)
 * and it is validated again on every read, as an import is.
 */
export function createTripRepository(dependencies: TripRepositoryDependencies): TripRepository {
  const { database, parseTrip, google } = dependencies;
  const createTripId = dependencies.createTripId ?? (() => crypto.randomUUID());
  const isOnline = dependencies.isOnline ?? (() => navigator.onLine);
  const timestamp = () => (dependencies.now?.() ?? new Date()).toISOString();

  function toStoredTrip(row: unknown): StoredTrip | undefined {
    const record = storedTripRecordSchema.safeParse(row);
    const trip = record.success ? parseTrip(record.data.sourceText) : undefined;
    if (!record.success || trip === undefined) {
      return undefined;
    }
    return {
      tripId: record.data.tripId,
      trip,
      sourceText: record.data.sourceText,
      mealSelections: record.data.mealSelections,
      visitedStopIds: record.data.visitedStopIds,
      savedAt: record.data.savedAt,
      storage: toStorage(record.data),
    };
  }

  async function readRecord(tripId: string): Promise<StoredTripRecord | undefined> {
    const record = storedTripRecordSchema.safeParse(await database.trips.get(tripId));
    return record.success ? record.data : undefined;
  }

  async function putRecord(record: StoredTripRecord): Promise<StoredTrip> {
    await database.trips.put(record);
    const storedTrip = toStoredTrip(record);
    if (storedTrip === undefined) {
      throw new Error('A record that was just validated failed to read back');
    }
    return storedTrip;
  }

  function getGoogle(): Result<GoogleGateways, TripSyncFailure> {
    if (google === undefined) {
      return fail('googleUnavailable');
    }
    return isOnline() ? succeed(google) : fail('offline');
  }

  async function createSheetTrip(sourceText: string, trip: Trip) {
    const gateways = getGoogle();
    if (!gateways.ok) {
      return gateways;
    }
    const created = await createTripSpreadsheet(gateways.value, trip);
    if (!created.ok) {
      return created;
    }
    const now = timestamp();
    return succeed(
      await putRecord({
        tripId: created.value.spreadsheetId,
        sourceText,
        mealSelections: {},
        visitedStopIds: [],
        savedAt: now,
        storage: {
          kind: 'googleSheet',
          spreadsheetId: created.value.spreadsheetId,
          spreadsheetUrl: created.value.spreadsheetUrl,
          lastSyncedAt: now,
          isShared: false,
        },
      }),
    );
  }

  /** Reads the Sheet; a valid version replaces the cached one, an invalid one is kept for the report. */
  async function refreshFromSheet(
    gateways: GoogleGateways,
    record: StoredTripRecord & { storage: { kind: 'googleSheet' } },
  ): Promise<Result<StoredTrip, TripSyncFailure>> {
    const sheetText = await readSpreadsheetAsText(gateways, record.storage.spreadsheetId);
    if (!sheetText.ok) {
      return sheetText;
    }
    const now = timestamp();
    const isValid = parseTrip(sheetText.value) !== undefined;
    // Sharing can change in Drive at any time; if asking fails, the last known answer stays.
    const shared = await gateways.drive.isFileShared(record.storage.spreadsheetId);
    return succeed(
      await putRecord({
        ...record,
        sourceText: isValid ? sheetText.value : record.sourceText,
        mealSelections: isValid ? {} : record.mealSelections,
        savedAt: isValid ? now : record.savedAt,
        storage: {
          kind: 'googleSheet',
          spreadsheetId: record.storage.spreadsheetId,
          spreadsheetUrl: record.storage.spreadsheetUrl,
          lastSyncedAt: now,
          isShared: shared.ok ? shared.value : record.storage.isShared,
          ...(isValid ? {} : { invalidSheetText: sheetText.value }),
        },
      }),
    );
  }

  async function syncRecord(
    record: StoredTripRecord,
  ): Promise<Result<StoredTrip, TripSyncFailure>> {
    const { storage } = record;
    if (storage.kind === 'device') {
      return succeed(await putRecord(record));
    }
    const gateways = getGoogle();
    if (!gateways.ok) {
      return gateways;
    }
    const written = await writeMealChoices({
      google: gateways.value,
      spreadsheetId: storage.spreadsheetId,
      choices: record.mealSelections,
    });
    if (!written.ok) {
      return written;
    }
    return refreshFromSheet(gateways.value, { ...record, storage });
  }

  /** Reads a trip Sheet that this device does not have yet and caches it. */
  async function adoptSheet(
    gateways: GoogleGateways,
    file: { fileId: string; webViewLink: string | undefined; isShared: boolean },
  ): Promise<Result<StoredTrip, OpenSharedTripFailure>> {
    const sheetText = await readSpreadsheetAsText(gateways, file.fileId);
    if (!sheetText.ok) {
      return sheetText;
    }
    if (parseTrip(sheetText.value) === undefined) {
      return fail('invalidTrip');
    }
    const now = timestamp();
    return succeed(
      await putRecord({
        tripId: file.fileId,
        sourceText: sheetText.value,
        mealSelections: {},
        visitedStopIds: [],
        savedAt: now,
        storage: {
          kind: 'googleSheet',
          spreadsheetId: file.fileId,
          spreadsheetUrl: file.webViewLink ?? buildSpreadsheetUrl(file.fileId),
          lastSyncedAt: now,
          isShared: file.isShared,
        },
      }),
    );
  }

  /** The Sheet behind a trip, ready to be shared; device-only trips cannot be. */
  async function getSharedSheet(
    tripId: string,
  ): Promise<
    Result<
      { gateways: GoogleGateways; record: StoredTripRecord; spreadsheetId: string },
      ShareTripFailure
    >
  > {
    const record = await readRecord(tripId);
    if (record === undefined) {
      return fail('notFound');
    }
    if (record.storage.kind !== 'googleSheet') {
      return fail('notInGoogleSheet');
    }
    const gateways = getGoogle();
    return gateways.ok
      ? succeed({ gateways: gateways.value, record, spreadsheetId: record.storage.spreadsheetId })
      : gateways;
  }

  async function listTrips(): Promise<StoredTrip[]> {
    const rows = await database.trips.toArray();
    return rows
      .map(toStoredTrip)
      .filter((storedTrip) => storedTrip !== undefined)
      .sort((first, second) =>
        first.trip.overview.startDate.localeCompare(second.trip.overview.startDate),
      );
  }

  return {
    listTrips,
    getTrip: async (tripId) => toStoredTrip(await database.trips.get(tripId)),
    saveTrip: async (sourceText, destination) => {
      const trip = parseTrip(sourceText);
      if (trip === undefined) {
        return fail('invalidTrip');
      }
      if (destination === 'googleSheet') {
        return createSheetTrip(sourceText, trip);
      }
      return succeed(
        await putRecord({
          tripId: createTripId(),
          sourceText,
          mealSelections: {},
          visitedStopIds: [],
          savedAt: timestamp(),
          storage: { kind: 'device' },
        }),
      );
    },
    deleteTrip: async (tripId) => {
      await database.trips.delete(tripId);
    },
    selectMealOption: async ({ tripId, stopId, restaurantId }) => {
      const record = await readRecord(tripId);
      if (record !== undefined) {
        await database.trips.put({
          ...record,
          mealSelections: { ...record.mealSelections, [stopId]: restaurantId },
        });
      }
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
    syncTrip: async (tripId) => {
      const record = await readRecord(tripId);
      return record === undefined ? fail('notFound') : syncRecord(record);
    },
    discoverTrips: async () => {
      const gateways = getGoogle();
      if (!gateways.ok) {
        return gateways;
      }
      const files = await gateways.value.drive.listTripFiles();
      if (!files.ok) {
        return fail(files.error === 'offline' ? 'offline' : 'googleError');
      }
      const knownIds = new Set(
        (await database.trips.toArray()).map(
          (row) => storedTripRecordSchema.safeParse(row).data?.tripId,
        ),
      );
      // A Sheet that does not validate has nothing to show, so it is skipped here.
      for (const file of files.value.filter((candidate) => !knownIds.has(candidate.fileId))) {
        await adoptSheet(gateways.value, file);
      }
      return succeed(await listTrips());
    },
    openSharedTrip: async (spreadsheetId) => {
      const gateways = getGoogle();
      if (!gateways.ok) {
        return gateways;
      }
      const existing = await readRecord(spreadsheetId);
      if (existing !== undefined) {
        return syncRecord(existing);
      }
      return adoptSheet(gateways.value, {
        fileId: spreadsheetId,
        webViewLink: undefined,
        isShared: true,
      });
    },
    shareTrip: async ({ tripId, emailAddress, role }) => {
      if (!isValidEmailAddress(emailAddress)) {
        return fail('invalidEmail');
      }
      const sheet = await getSharedSheet(tripId);
      if (!sheet.ok) {
        return sheet;
      }
      const shared = await sheet.value.gateways.drive.shareFile({
        fileId: sheet.value.spreadsheetId,
        emailAddress: emailAddress.trim(),
        role,
      });
      if (!shared.ok) {
        return fail(shared.error === 'badRequest' ? 'invalidEmail' : toSyncFailure(shared.error));
      }
      const { record } = sheet.value;
      if (record.storage.kind === 'googleSheet') {
        await database.trips.put({ ...record, storage: { ...record.storage, isShared: true } });
      }
      return succeed(undefined);
    },
    listTripShares: async (tripId) => {
      const sheet = await getSharedSheet(tripId);
      if (!sheet.ok) {
        return sheet;
      }
      const permissions = await sheet.value.gateways.drive.listPermissions(
        sheet.value.spreadsheetId,
      );
      return permissions.ok ? permissions : fail(toSyncFailure(permissions.error));
    },
  };
}
