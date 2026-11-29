import { describe, expect, it } from 'vitest';
import { validateImportText } from '../src/features/import';
import { createTripRepository, EasyTravelDatabase } from '../src/infrastructure/storage';
import { FakeGoogle } from './fakes/fakeGoogle';
import { lisbonText } from './fixtures/lisbonTrip';

function createRepository(
  google: FakeGoogle,
  database = new EasyTravelDatabase(`test-${crypto.randomUUID()}`),
) {
  return createTripRepository({
    database,
    parseTrip: (text) => validateImportText(text).trip,
    google: google.gateways,
    isOnline: () => true,
    createTripId: () => 'device-trip',
  });
}

async function createSharedSetup() {
  const google = new FakeGoogle();
  const owner = createRepository(google);
  const saved = await owner.saveTrip(lisbonText, 'googleSheet');
  if (!saved.ok) {
    throw new Error(saved.error);
  }
  return { google, owner, tripId: saved.value.tripId };
}

describe('sharing a trip', () => {
  it('gives access by email and marks the trip as shared', async () => {
    const { google, owner, tripId } = await createSharedSetup();
    expect((await owner.getTrip(tripId))?.storage).toMatchObject({ isShared: false });
    expect(
      await owner.shareTrip({ tripId, emailAddress: ' ana@example.com ', role: 'writer' }),
    ).toEqual({
      ok: true,
      value: undefined,
    });
    expect(google.spreadsheets.get(tripId)?.permissions.at(-1)).toEqual({
      emailAddress: 'ana@example.com',
      displayName: undefined,
      role: 'writer',
    });
    expect((await owner.getTrip(tripId))?.storage).toMatchObject({ isShared: true });
    expect(await owner.listTripShares(tripId)).toEqual({
      ok: true,
      value: [
        { emailAddress: 'yo@example.com', displayName: 'Yo', role: 'owner' },
        { emailAddress: 'ana@example.com', displayName: undefined, role: 'writer' },
      ],
    });
  });

  it('rejects emails that are malformed or that Google refuses', async () => {
    const { owner, tripId } = await createSharedSetup();
    expect(await owner.shareTrip({ tripId, emailAddress: 'ana', role: 'reader' })).toEqual({
      ok: false,
      error: 'invalidEmail',
    });
    expect(
      await owner.shareTrip({ tripId, emailAddress: 'ana@example.org', role: 'reader' }),
    ).toEqual({
      ok: false,
      error: 'invalidEmail',
    });
  });

  it('cannot share a trip that only lives on this device', async () => {
    const { owner } = await createSharedSetup();
    await owner.saveTrip(lisbonText, 'device');
    expect(
      await owner.shareTrip({
        tripId: 'device-trip',
        emailAddress: 'ana@example.com',
        role: 'reader',
      }),
    ).toEqual({
      ok: false,
      error: 'notInGoogleSheet',
    });
    expect(await owner.listTripShares('device-trip')).toEqual({
      ok: false,
      error: 'notInGoogleSheet',
    });
    expect(await owner.listTripShares('missing')).toEqual({ ok: false, error: 'notFound' });
  });

  it('reports Google failures while sharing', async () => {
    const { google, owner, tripId } = await createSharedSetup();
    google.failure = 'forbidden';
    expect(
      await owner.shareTrip({ tripId, emailAddress: 'ana@example.com', role: 'reader' }),
    ).toEqual({
      ok: false,
      error: 'forbidden',
    });
    expect(await owner.listTripShares(tripId)).toEqual({ ok: false, error: 'forbidden' });
  });

  it('notices on sync that the Sheet was shared from Drive', async () => {
    const { google, owner, tripId } = await createSharedSetup();
    google.spreadsheets.get(tripId)?.permissions.push({
      emailAddress: 'luis@example.com',
      displayName: undefined,
      role: 'reader',
    });
    const synced = await owner.syncTrip(tripId);
    expect(synced.ok && synced.value.storage).toMatchObject({ isShared: true });
  });
});

describe('opening a trip shared with me', () => {
  it('reads and caches the Sheet chosen in the Picker', async () => {
    const { google, tripId } = await createSharedSetup();
    const guest = createRepository(google);
    const opened = await guest.openSharedTrip(tripId);
    expect(opened.ok && opened.value.trip.overview.destination).toBe('Lisboa');
    expect(opened.ok && opened.value.storage).toMatchObject({
      kind: 'googleSheet',
      isShared: true,
    });
    expect(await guest.listTrips()).toHaveLength(1);
    // Opening it again refreshes the same trip.
    const again = await guest.openSharedTrip(tripId);
    expect(again.ok && again.value.tripId).toBe(tripId);
    expect(await guest.listTrips()).toHaveLength(1);
  });

  it('refuses a Sheet that is not a valid trip', async () => {
    const google = new FakeGoogle();
    const created = await google.createSpreadsheet({
      title: 'Lista de la compra',
      tabs: [{ title: 'Hoja 1', rows: [['pan']] }],
    });
    const guest = createRepository(google);
    expect(created.ok && (await guest.openSharedTrip(created.value.spreadsheetId))).toEqual({
      ok: false,
      error: 'invalidTrip',
    });
    expect(await guest.openSharedTrip('does-not-exist')).toEqual({ ok: false, error: 'notFound' });
  });

  it('needs Google', async () => {
    const repository = createTripRepository({
      database: new EasyTravelDatabase(`test-${crypto.randomUUID()}`),
      parseTrip: (text) => validateImportText(text).trip,
    });
    expect(await repository.openSharedTrip('abc')).toEqual({
      ok: false,
      error: 'googleUnavailable',
    });
  });
});
