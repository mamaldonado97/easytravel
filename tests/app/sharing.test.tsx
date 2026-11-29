import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { validateImportText } from '../../src/features/import';
import { createTripRepository, type EasyTravelDatabase } from '../../src/infrastructure/storage';
import { FakeGoogle, FakeGoogleAuth, FakePicker } from '../fakes/fakeGoogle';
import { lisbonText } from '../fixtures/lisbonTrip';
import { createTestDatabase, renderApp } from './renderApp';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-29T10:00:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

async function saveTrip(
  database: EasyTravelDatabase,
  api: FakeGoogle,
  destination: 'device' | 'googleSheet',
) {
  const saved = await createTripRepository({
    database,
    parseTrip: (text) => validateImportText(text).trip,
    google: api.gateways,
    isOnline: () => true,
  }).saveTrip(lisbonText, destination);
  if (!saved.ok) {
    throw new Error(saved.error);
  }
  return saved.value.tripId;
}

describe('sharing the trip Sheet by email', () => {
  it('shares from the summary and lists who has access', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const tripId = await saveTrip(database, api, 'googleSheet');
    renderApp(`/viaje/${tripId}/resumen`, {
      database,
      google: { auth: new FakeGoogleAuth(true), api },
    });

    fireEvent.click(await screen.findByRole('link', { name: 'Compartir' }));
    expect(await screen.findByRole('heading', { name: 'Compartir viaje' })).toBeInTheDocument();
    expect(await screen.findByText('Todavía no lo has compartido con nadie.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Correo de Google de la otra persona'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByLabelText('Ver el viaje'));
    fireEvent.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(await screen.findByText(/ana@example.com ya tiene acceso/)).toBeInTheDocument();
    expect(api.spreadsheets.get(tripId)?.permissions.at(-1)?.role).toBe('reader');
    const people = within(await screen.findByRole('region', { name: 'Con acceso' }));
    expect(await people.findByText('ana@example.com')).toBeInTheDocument();
    expect(people.getByText('Puede ver')).toBeInTheDocument();
    expect(people.getByText('Propietario')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Volver' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Volver' }));
    expect(await screen.findByText('Compartido')).toBeInTheDocument();
  });

  it('explains an email Google refuses', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const tripId = await saveTrip(database, api, 'googleSheet');
    renderApp(`/viaje/${tripId}/compartir`, {
      database,
      google: { auth: new FakeGoogleAuth(true), api },
    });
    fireEvent.change(await screen.findByLabelText('Correo de Google de la otra persona'), {
      target: { value: 'ana@example.org' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Compartir' }));
    expect(await screen.findByText('Ese correo no parece válido. Revísalo.')).toBeInTheDocument();
  });

  it('asks to connect first, and does not offer sharing for device-only trips', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const sheetTripId = await saveTrip(database, api, 'googleSheet');
    const auth = new FakeGoogleAuth(false);
    renderApp(`/viaje/${sheetTripId}/compartir`, { database, google: { auth, api } });
    expect(
      await screen.findByText('Conecta con Google para compartir el viaje.'),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Conectar con Google' }).at(-1) as HTMLElement,
    );
    expect(await screen.findByLabelText('Correo de Google de la otra persona')).toBeInTheDocument();
  });

  it('explains that a device-only trip cannot be shared', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const deviceTripId = await saveTrip(database, api, 'device');
    renderApp(`/viaje/${deviceTripId}/compartir`, {
      database,
      google: { auth: new FakeGoogleAuth(true), api },
    });
    expect(await screen.findByText(/Este viaje solo está en este dispositivo/)).toBeInTheDocument();
  });
});

describe('opening a trip shared with me', () => {
  it('picks the Sheet in Google Picker and opens the trip', async () => {
    const api = new FakeGoogle();
    const tripId = await saveTrip(createTestDatabase(), api, 'googleSheet');
    const picker = new FakePicker();
    picker.nextPick = { fileId: tripId };
    const auth = new FakeGoogleAuth(false);
    const { router } = renderApp('/', { google: { auth, api, picker } });

    fireEvent.click(await screen.findByRole('button', { name: 'Abrir viaje compartido conmigo' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toContain(`/viaje/${tripId}/dia/`);
    });
    expect(auth.connectCalls).toBe(1);
    expect(picker.pickCalls).toBe(1);
  });

  it('stays quiet when the picker is cancelled and explains a Sheet that is not a trip', async () => {
    const api = new FakeGoogle();
    const created = await api.createSpreadsheet({
      title: 'Otra cosa',
      tabs: [{ title: 'Hoja 1', rows: [['x']] }],
    });
    const picker = new FakePicker();
    renderApp('/', { google: { auth: new FakeGoogleAuth(true), api, picker } });
    const button = await screen.findByRole('button', { name: 'Abrir viaje compartido conmigo' });

    fireEvent.click(button);
    await waitFor(() => {
      expect(picker.pickCalls).toBe(1);
      expect(button).toBeEnabled();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    if (created.ok) {
      picker.nextPick = { fileId: created.value.spreadsheetId };
    }
    fireEvent.click(button);
    expect(await screen.findByText(/Ese Sheet no es un viaje de EasyTravel/)).toBeInTheDocument();
  });

  it('explains when the Picker is not configured', async () => {
    renderApp('/', { google: { auth: new FakeGoogleAuth(true), api: new FakeGoogle() } });
    expect(
      await screen.findByRole('button', { name: 'Abrir viaje compartido conmigo' }),
    ).toBeDisabled();
    expect(screen.getByText(/falta configurar la clave de API/)).toBeInTheDocument();
  });

  it('is not offered without Google', async () => {
    renderApp('/');
    await screen.findByRole('heading', { name: 'Mis viajes' });
    expect(
      screen.queryByRole('button', { name: 'Abrir viaje compartido conmigo' }),
    ).not.toBeInTheDocument();
  });
});
