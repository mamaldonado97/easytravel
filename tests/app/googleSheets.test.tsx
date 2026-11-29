import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { validateImportText } from '../../src/features/import';
import { createTripRepository, type EasyTravelDatabase } from '../../src/infrastructure/storage';
import { FakeGoogle, FakeGoogleAuth } from '../fakes/fakeGoogle';
import { lisbonText } from '../fixtures/lisbonTrip';
import { createTestDatabase, renderApp } from './renderApp';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-29T10:00:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

/** A trip Sheet created earlier, as if on another visit to the app. */
async function createExistingSheetTrip(database: EasyTravelDatabase, api: FakeGoogle) {
  const repository = createTripRepository({
    database,
    parseTrip: (text) => validateImportText(text).trip,
    google: api.gateways,
    isOnline: () => true,
  });
  const saved = await repository.saveTrip(lisbonText, 'googleSheet');
  if (!saved.ok) {
    throw new Error(saved.error);
  }
  return saved.value.tripId;
}

describe('creating the Google Sheet from the import screen', () => {
  it('connects to Google from the click, creates the Sheet and opens the trip', async () => {
    const auth = new FakeGoogleAuth(false);
    const api = new FakeGoogle();
    renderApp('/importar', { google: { auth, api } });
    fireEvent.change(await screen.findByLabelText('Respuesta de la IA'), {
      target: { value: lisbonText },
    });
    await screen.findByText('Todo correcto: el viaje está listo.');
    fireEvent.click(screen.getByRole('button', { name: 'Crear Google Sheet' }));

    await screen.findByRole('heading', { name: 'Lisboa' });
    expect(auth.connectCalls).toBe(1);
    expect(api.spreadsheets.size).toBe(1);
    const status = within(screen.getByRole('region', { name: 'Estado del Google Sheet' }));
    expect(status.getByRole('link', { name: 'Abrir el Google Sheet' })).toHaveAttribute(
      'href',
      'https://docs.google.com/spreadsheets/d/sheet-1/edit',
    );
    expect(await status.findByText(/Google Sheet · sincronizado el/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Volver' }));
    expect(await screen.findByText('En Google Sheets')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Quitar el viaje a Lisboa de este dispositivo' }),
    ).toBeInTheDocument();
  });

  it('can still keep the trip on this device only', async () => {
    const api = new FakeGoogle();
    renderApp('/importar', { google: { auth: new FakeGoogleAuth(true), api } });
    fireEvent.change(await screen.findByLabelText('Respuesta de la IA'), {
      target: { value: lisbonText },
    });
    await screen.findByText('Todo correcto: el viaje está listo.');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar solo en este dispositivo' }));
    await screen.findByRole('heading', { name: 'Lisboa' });
    expect(api.spreadsheets.size).toBe(0);
    expect(
      screen.queryByRole('region', { name: 'Estado del Google Sheet' }),
    ).not.toBeInTheDocument();
  });

  it('explains a failed connection or a Google error', async () => {
    const auth = new FakeGoogleAuth(false);
    auth.shouldFailToConnect = true;
    const api = new FakeGoogle();
    renderApp('/importar', { google: { auth, api } });
    fireEvent.change(await screen.findByLabelText('Respuesta de la IA'), {
      target: { value: lisbonText },
    });
    await screen.findByText('Todo correcto: el viaje está listo.');
    fireEvent.click(screen.getByRole('button', { name: 'Crear Google Sheet' }));
    expect(await screen.findByText(/No se ha podido conectar con Google/)).toBeInTheDocument();

    auth.shouldFailToConnect = false;
    api.failure = 'serverError';
    fireEvent.click(screen.getByRole('button', { name: 'Crear Google Sheet' }));
    expect(await screen.findByText(/Google no ha respondido bien/)).toBeInTheDocument();
  });
});

describe('a trip kept in a Google Sheet', () => {
  it('shows edits made by hand in the Sheet', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const tripId = await createExistingSheetTrip(database, api);
    api.setCell({
      spreadsheetId: tripId,
      tabTitle: 'itinerario',
      rowIndex: 5,
      columnIndex: 8,
      value: 'Graça, barrio y mirador',
    });
    renderApp(`/viaje/${tripId}/dia/2026-12-12`, {
      database,
      google: { auth: new FakeGoogleAuth(true), api },
    });
    expect(await screen.findByText('Graça, barrio y mirador')).toBeInTheDocument();
  });

  it('keeps the last valid version of a broken Sheet and shows the report', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const tripId = await createExistingSheetTrip(database, api);
    api.setCell({
      spreadsheetId: tripId,
      tabTitle: 'itinerario',
      rowIndex: 4,
      columnIndex: 4,
      value: '10:30',
    });
    renderApp(`/viaje/${tripId}/dia/2026-12-12`, {
      database,
      google: { auth: new FakeGoogleAuth(true), api },
    });

    expect(await screen.findByText(/El Sheet tiene errores/)).toBeInTheDocument();
    expect(screen.getByText('09:45')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Ver informe' }));
    expect(
      await screen.findByRole('heading', { name: 'Errores del Google Sheet' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Sección itinerario · Fila 4 · Columna hora_fin')).toBeInTheDocument();
  });

  it('asks to connect when the session has expired, and syncs once connected', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const tripId = await createExistingSheetTrip(database, api);
    api.setCell({
      spreadsheetId: tripId,
      tabTitle: 'itinerario',
      rowIndex: 5,
      columnIndex: 8,
      value: 'Graça renovada',
    });
    const auth = new FakeGoogleAuth(false);
    renderApp(`/viaje/${tripId}/dia/2026-12-12`, { database, google: { auth, api } });

    const prompt = await screen.findByText(
      'Conecta con Google para traer los últimos cambios del Sheet.',
    );
    expect(screen.queryByText('Graça renovada')).not.toBeInTheDocument();
    fireEvent.click(
      within(prompt.parentElement as HTMLElement).getByRole('button', {
        name: 'Conectar con Google',
      }),
    );
    expect(await screen.findByText('Graça renovada')).toBeInTheDocument();
  });

  it('sends the meal choice to the Sheet', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const tripId = await createExistingSheetTrip(database, api);
    renderApp(`/viaje/${tripId}/comida/2-1`, {
      database,
      google: { auth: new FakeGoogleAuth(true), api },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Elegir Doce Mila' }));
    await waitFor(() => {
      expect(
        api.getCell({
          spreadsheetId: tripId,
          tabTitle: 'itinerario',
          rowIndex: 3,
          column: 'ref_id',
        }),
      ).toBe('R02');
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Elegir Doce Mila' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });

  it('reports a Sheet that cannot be reached and lets the traveller retry', async () => {
    const database = createTestDatabase();
    const api = new FakeGoogle();
    const tripId = await createExistingSheetTrip(database, api);
    api.failure = 'forbidden';
    renderApp(`/viaje/${tripId}/dia/2026-12-12`, {
      database,
      google: { auth: new FakeGoogleAuth(true), api },
    });
    expect(await screen.findByText('No tienes permiso para abrir este Sheet.')).toBeInTheDocument();
    api.failure = undefined;
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => {
      expect(
        screen.queryByText('No tienes permiso para abrir este Sheet.'),
      ).not.toBeInTheDocument();
    });
  });
});

describe('"Mis viajes" with Google', () => {
  it('invites to connect, then lists the trip Sheets found in Drive', async () => {
    const api = new FakeGoogle();
    await createExistingSheetTrip(createTestDatabase(), api);
    const auth = new FakeGoogleAuth(false);
    renderApp('/', { google: { auth, api } });
    expect(await screen.findByText(/Todavía no tienes viajes/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Conectar con Google' }));
    expect(await screen.findByRole('heading', { name: 'Lisboa' })).toBeInTheDocument();
    expect(screen.getByText('En Google Sheets')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Conectar con Google' })).not.toBeInTheDocument();
  });
});
