import { describe, expect, it } from 'vitest';
import { validateImportText } from '../src/features/import';
import {
  createImportDraftStore,
  createLocalTripRepository,
  EasyTravelDatabase,
} from '../src/infrastructure/storage';
import { lisbonText } from './fixtures/lisbonTrip';

function createTestDatabase() {
  return new EasyTravelDatabase(`test-${crypto.randomUUID()}`);
}

function createRepository(database = createTestDatabase()) {
  return createLocalTripRepository({
    database,
    parseTrip: (text) => validateImportText(text).trip,
    createTripId: () => 'trip-1',
  });
}

describe('local trip repository', () => {
  it('saves a valid trip and reads it back validated', async () => {
    const repository = createRepository();
    const saved = await repository.saveTrip(lisbonText);
    expect(saved.ok).toBe(true);
    const storedTrip = await repository.getTrip('trip-1');
    expect(storedTrip?.trip.overview.destination).toBe('Lisboa');
    expect(storedTrip?.mealSelections).toEqual({});
    expect(await repository.listTrips()).toHaveLength(1);
  });

  it('refuses an invalid trip', async () => {
    const repository = createRepository();
    expect(await repository.saveTrip('no es una salida')).toEqual({
      ok: false,
      error: 'invalidTrip',
    });
    expect(await repository.listTrips()).toEqual([]);
  });

  it('remembers meal choices', async () => {
    const repository = createRepository();
    await repository.saveTrip(lisbonText);
    await repository.selectMealOption({ tripId: 'trip-1', stopId: '2-12', restaurantId: 'R08' });
    await repository.selectMealOption({ tripId: 'trip-1', stopId: '3-1', restaurantId: 'R11' });
    expect((await repository.getTrip('trip-1'))?.mealSelections).toEqual({
      '2-12': 'R08',
      '3-1': 'R11',
    });
    await repository.selectMealOption({ tripId: 'missing', stopId: '2-12', restaurantId: 'R08' });
    expect(await repository.getTrip('missing')).toBeUndefined();
  });

  it('remembers visited stops', async () => {
    const repository = createRepository();
    await repository.saveTrip(lisbonText);
    await repository.setStopVisited({ tripId: 'trip-1', stopId: '2-2', isVisited: true });
    await repository.setStopVisited({ tripId: 'trip-1', stopId: '2-3', isVisited: true });
    await repository.setStopVisited({ tripId: 'trip-1', stopId: '2-2', isVisited: false });
    expect((await repository.getTrip('trip-1'))?.visitedStopIds).toEqual(['2-3']);
    await repository.setStopVisited({ tripId: 'missing', stopId: '2-2', isVisited: true });
  });

  it('reads records saved before visited stops existed', async () => {
    const database = createTestDatabase();
    await database.trips.put({
      tripId: 'old',
      sourceText: lisbonText,
      mealSelections: {},
      savedAt: '',
    });
    expect((await createRepository(database).getTrip('old'))?.visitedStopIds).toEqual([]);
  });

  it('deletes trips', async () => {
    const repository = createRepository();
    await repository.saveTrip(lisbonText);
    await repository.deleteTrip('trip-1');
    expect(await repository.listTrips()).toEqual([]);
  });

  it('ignores rows that are corrupt or no longer validate', async () => {
    const database = createTestDatabase();
    const repository = createRepository(database);
    await database.trips.put({ tripId: 'broken', sourceText: 42 });
    await database.trips.put({
      tripId: 'stale',
      sourceText: 'texto',
      mealSelections: {},
      savedAt: '',
    });
    expect(await repository.listTrips()).toEqual([]);
    expect(await repository.getTrip('stale')).toBeUndefined();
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
