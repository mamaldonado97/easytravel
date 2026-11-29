import { describe, expect, it } from 'vitest';
import { validateImportText } from '../src/features/import';
import {
  createImportDraftStore,
  createTripRepository,
  EasyTravelDatabase,
  type GoogleGateways,
} from '../src/infrastructure/storage';
import { FakeGoogle } from './fakes/fakeGoogle';
import { lisbonText } from './fixtures/lisbonTrip';

function createTestDatabase() {
  return new EasyTravelDatabase(`test-${crypto.randomUUID()}`);
}

function createRepository(
  options: {
    database?: EasyTravelDatabase;
    google?: GoogleGateways;
    isOnline?: () => boolean;
  } = {},
) {
  return createTripRepository({
    database: options.database ?? createTestDatabase(),
    parseTrip: (text) => validateImportText(text).trip,
    google: options.google,
    isOnline: options.isOnline ?? (() => true),
    createTripId: () => 'trip-1',
    now: () => new Date('2026-11-29T10:00:00Z'),
  });
}

const ITINERARY_TAB = 'itinerario';
// Itinerary row 4 of the fixture (Senhora do Monte) is row index 4 in the tab, after the header.
const SENHORA_DO_MONTE_ROW_INDEX = 4;
const END_TIME_COLUMN = 4;
const DETAIL_COLUMN = 15;
// The Saturday dinner (dia 2, orden 12) is itinerary row 14.
const SATURDAY_DINNER_ROW_INDEX = 14;

describe('trip repository on this device', () => {
  it('saves a valid trip and reads it back validated', async () => {
    const repository = createRepository();
    const saved = await repository.saveTrip(lisbonText, 'device');
    expect(saved.ok && saved.value.storage).toEqual({ kind: 'device' });
    const storedTrip = await repository.getTrip('trip-1');
    expect(storedTrip?.trip.overview.destination).toBe('Lisboa');
    expect(await repository.listTrips()).toHaveLength(1);
    expect(await repository.syncTrip('trip-1')).toMatchObject({ ok: true });
  });

  it('refuses an invalid trip', async () => {
    const repository = createRepository();
    expect(await repository.saveTrip('no es una salida', 'device')).toEqual({
      ok: false,
      error: 'invalidTrip',
    });
  });

  it('remembers meal choices and visited stops', async () => {
    const repository = createRepository();
    await repository.saveTrip(lisbonText, 'device');
    await repository.selectMealOption({ tripId: 'trip-1', stopId: '2-12', restaurantId: 'R08' });
    await repository.setStopVisited({ tripId: 'trip-1', stopId: '2-2', isVisited: true });
    await repository.setStopVisited({ tripId: 'trip-1', stopId: '2-3', isVisited: true });
    await repository.setStopVisited({ tripId: 'trip-1', stopId: '2-2', isVisited: false });
    const storedTrip = await repository.getTrip('trip-1');
    expect(storedTrip?.mealSelections).toEqual({ '2-12': 'R08' });
    expect(storedTrip?.visitedStopIds).toEqual(['2-3']);
    await repository.selectMealOption({ tripId: 'missing', stopId: '2-12', restaurantId: 'R08' });
    await repository.setStopVisited({ tripId: 'missing', stopId: '2-2', isVisited: true });
    expect(await repository.syncTrip('missing')).toEqual({ ok: false, error: 'notFound' });
  });

  it('reads records written by earlier versions of the app', async () => {
    const database = createTestDatabase();
    await database.trips.put({
      tripId: 'old',
      sourceText: lisbonText,
      mealSelections: {},
      savedAt: '',
    });
    const storedTrip = await createRepository({ database }).getTrip('old');
    expect(storedTrip?.visitedStopIds).toEqual([]);
    expect(storedTrip?.storage).toEqual({ kind: 'device' });
  });

  it('ignores rows that are corrupt or no longer validate, and deletes trips', async () => {
    const database = createTestDatabase();
    const repository = createRepository({ database });
    await database.trips.put({ tripId: 'broken', sourceText: 42 });
    await database.trips.put({
      tripId: 'stale',
      sourceText: 'texto',
      mealSelections: {},
      savedAt: '',
    });
    expect(await repository.listTrips()).toEqual([]);
    await repository.saveTrip(lisbonText, 'device');
    await repository.deleteTrip('trip-1');
    expect(await repository.listTrips()).toEqual([]);
  });

  it('cannot reach Google when it is not configured', async () => {
    const repository = createRepository();
    expect(await repository.saveTrip(lisbonText, 'googleSheet')).toEqual({
      ok: false,
      error: 'googleUnavailable',
    });
    expect(await repository.discoverTrips()).toEqual({ ok: false, error: 'googleUnavailable' });
  });
});

describe('trip repository backed by Google Sheets', () => {
  async function createSheetTrip() {
    const google = new FakeGoogle();
    let isOnline = true;
    const database = createTestDatabase();
    const repository = createRepository({
      database,
      google: google.gateways,
      isOnline: () => isOnline,
    });
    const saved = await repository.saveTrip(lisbonText, 'googleSheet');
    if (!saved.ok) {
      throw new Error(saved.error);
    }
    return {
      google,
      repository,
      database,
      tripId: saved.value.tripId,
      goOffline: () => {
        isOnline = false;
      },
    };
  }

  it('creates a Sheet with the ten tabs, the header first, and marks it as a trip', async () => {
    const { google, tripId, repository } = await createSheetTrip();
    const spreadsheet = google.spreadsheets.get(tripId);
    expect(spreadsheet?.title).toBe('Viaje · Lisboa · 2026-12-11');
    expect([...(spreadsheet?.tabs.keys() ?? [])]).toEqual([
      'meta',
      'viaje',
      'dias',
      'lugares',
      'guia',
      'restaurantes',
      'itinerario',
      'transporte',
      'info_practica',
      'avisos',
    ]);
    expect(spreadsheet?.tabs.get('meta')).toEqual([
      ['schema_version', 'destino', 'fecha_inicio', 'fecha_fin', 'generado_en'],
      ['3', 'Lisboa', '2026-12-11', '2026-12-13', '2026-11-28'],
    ]);
    expect(spreadsheet?.isTrip).toBe(true);
    expect((await repository.getTrip(tripId))?.storage).toMatchObject({
      kind: 'googleSheet',
      spreadsheetId: tripId,
      lastSyncedAt: '2026-11-29T10:00:00.000Z',
      pendingChangeCount: 0,
    });
  });

  it('shows a hand edit of the Sheet after syncing', async () => {
    const { google, tripId, repository } = await createSheetTrip();
    google.setCell({
      spreadsheetId: tripId,
      tabTitle: 'lugares',
      rowIndex: 2,
      columnIndex: 1,
      value: 'Graça y su mirador',
    });
    const synced = await repository.syncTrip(tripId);
    expect(synced.ok && synced.value.trip.places[1]?.name).toBe('Graça y su mirador');
  });

  it('keeps the last valid version when a hand edit breaks the Sheet', async () => {
    const { google, tripId, repository } = await createSheetTrip();
    const endTimeCell = {
      spreadsheetId: tripId,
      tabTitle: ITINERARY_TAB,
      rowIndex: SENHORA_DO_MONTE_ROW_INDEX,
      columnIndex: END_TIME_COLUMN,
    };
    google.setCell({ ...endTimeCell, value: '10:30' });
    const synced = await repository.syncTrip(tripId);
    expect(synced.ok).toBe(true);
    if (synced.ok && synced.value.storage.kind === 'googleSheet') {
      expect(synced.value.trip.itinerary[3]?.endTime).toBe(605);
      expect(validateImportText(synced.value.storage.invalidSheetText ?? '').issues).toEqual([
        expect.objectContaining({ code: 'END_TIME_MISMATCH', section: 'itinerario', rowNumber: 4 }),
      ]);
    }
    google.setCell({ ...endTimeCell, value: '10:05' });
    const fixed = await repository.syncTrip(tripId);
    expect(fixed.ok && fixed.value.storage).toMatchObject({ invalidSheetText: undefined });
  });

  it('writes a meal choice to the ref_id of its itinerary row', async () => {
    const { google, tripId, repository } = await createSheetTrip();
    await repository.selectMealOption({ tripId, stopId: '2-12', restaurantId: 'R08' });
    expect((await repository.getTrip(tripId))?.storage).toMatchObject({ pendingChangeCount: 1 });
    const synced = await repository.syncTrip(tripId);
    expect(
      google.getCell({
        spreadsheetId: tripId,
        tabTitle: ITINERARY_TAB,
        rowIndex: SATURDAY_DINNER_ROW_INDEX,
        column: 'ref_id',
      }),
    ).toBe('R08');
    expect(synced.ok && synced.value.mealSelections).toEqual({});
    expect(synced.ok && synced.value.storage).toMatchObject({ pendingChangeCount: 0 });
    expect(synced.ok && synced.value.trip.itinerary[13]?.refId).toBe('R08');
  });

  it('finds the row by dia and orden even if rows were moved in the Sheet', async () => {
    const { google, tripId, repository } = await createSheetTrip();
    const tabs = google.spreadsheets.get(tripId)?.tabs;
    const [header = [], ...stops] = tabs?.get(ITINERARY_TAB) ?? [];
    tabs?.set(ITINERARY_TAB, [header, ...stops.reverse()]);
    await repository.selectMealOption({ tripId, stopId: '2-12', restaurantId: 'R09' });
    await repository.syncTrip(tripId);
    const movedRowIndex = (tabs?.get(ITINERARY_TAB) ?? []).findIndex(
      (row) => row[0] === '2' && row[2] === '12',
    );
    expect(
      google.getCell({
        spreadsheetId: tripId,
        tabTitle: ITINERARY_TAB,
        rowIndex: movedRowIndex,
        column: 'ref_id',
      }),
    ).toBe('R09');
  });

  it('keeps changes pending while offline or when Google fails', async () => {
    const { google, tripId, repository, goOffline } = await createSheetTrip();
    await repository.selectMealOption({ tripId, stopId: '2-12', restaurantId: 'R08' });
    google.failure = 'serverError';
    expect(await repository.syncTrip(tripId)).toEqual({ ok: false, error: 'googleError' });
    google.failure = 'unauthorized';
    expect(await repository.syncTrip(tripId)).toEqual({ ok: false, error: 'notConnected' });
    goOffline();
    expect(await repository.syncTrip(tripId)).toEqual({ ok: false, error: 'offline' });
    expect((await repository.getTrip(tripId))?.mealSelections).toEqual({ '2-12': 'R08' });
  });

  it('reports a Sheet that was deleted or is not shared', async () => {
    const { google, tripId, repository } = await createSheetTrip();
    google.failure = 'forbidden';
    expect(await repository.syncTrip(tripId)).toEqual({ ok: false, error: 'forbidden' });
    google.failure = undefined;
    google.spreadsheets.delete(tripId);
    expect(await repository.syncTrip(tripId)).toEqual({ ok: false, error: 'notFound' });
  });

  it('discovers trip Sheets this device does not have, and skips broken ones', async () => {
    const { google, tripId, database } = await createSheetTrip();
    const brokenTrip = await google.createSpreadsheet({
      title: 'Roto',
      tabs: [{ title: 'meta', rows: [['x']] }],
    });
    if (brokenTrip.ok) {
      await google.markAsTrip(brokenTrip.value.spreadsheetId);
    }
    const otherDevice = createRepository({ google: google.gateways });
    const discovered = await otherDevice.discoverTrips();
    expect(discovered.ok && discovered.value.map((storedTrip) => storedTrip.tripId)).toEqual([
      tripId,
    ]);
    expect(discovered.ok && discovered.value[0]?.storage).toMatchObject({
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${tripId}/edit`,
    });
    const again = await otherDevice.discoverTrips();
    expect(again.ok && again.value).toHaveLength(1);
    expect(await database.trips.count()).toBe(1);
  });

  it('reports why discovery or creation failed', async () => {
    const { google, repository, goOffline } = await createSheetTrip();
    google.failure = 'serverError';
    expect(await repository.discoverTrips()).toEqual({ ok: false, error: 'googleError' });
    expect(await repository.saveTrip(lisbonText, 'googleSheet')).toEqual({
      ok: false,
      error: 'googleError',
    });
    goOffline();
    expect(await repository.discoverTrips()).toEqual({ ok: false, error: 'offline' });
  });

  it('pads rows that Sheets returns without their trailing empty cells', async () => {
    const { google, tripId, repository } = await createSheetTrip();
    // With its detail emptied, the arrival row ends in empty cells, which Sheets drops.
    google.setCell({
      spreadsheetId: tripId,
      tabTitle: ITINERARY_TAB,
      rowIndex: 1,
      columnIndex: DETAIL_COLUMN,
      value: '',
    });
    const synced = await repository.syncTrip(tripId);
    expect(synced.ok && synced.value.storage).toMatchObject({ invalidSheetText: undefined });
    expect(synced.ok && synced.value.trip.itinerary[0]?.transferToNext.detail).toBeUndefined();
  });
});

describe('import draft store', () => {
  it('keeps one draft and discards it', async () => {
    const store = createImportDraftStore(createTestDatabase());
    expect(await store.loadDraft()).toBeUndefined();
    await store.saveDraft('primero');
    await store.saveDraft('segundo');
    expect((await store.loadDraft())?.text).toBe('segundo');
    await store.deleteDraft();
    expect(await store.loadDraft()).toBeUndefined();
  });
});
