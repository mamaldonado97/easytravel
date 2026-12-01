import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadV4Plan, type JsonObject } from '../fixtures/v4Fixture';
import { fillLisbonForm, pasteAnswer, planLisbonTrip, reachAnswerStep } from './lisbonTripSetup';
import { createTestDatabase, renderApp } from './renderApp';

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('planning a new trip', () => {
  it('is reached from "Mis viajes"', async () => {
    renderApp('/');
    fireEvent.click(await screen.findByRole('link', { name: 'Planificar un viaje nuevo' }));
    expect(await screen.findByRole('heading', { name: 'Nuevo viaje' })).toBeInTheDocument();
    expect(screen.getByText('Paso 1 de 3')).toBeInTheDocument();
  });

  it('points out what is missing in the form', async () => {
    renderApp('/nuevo-viaje');
    fireEvent.click(await screen.findByRole('button', { name: 'Preparar el prompt' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa los datos marcados.');
    expect(screen.getByLabelText('Destino')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Destino')).toHaveAccessibleDescription(
      /Ciudad y país.*Este dato es obligatorio/,
    );
  });

  it('takes the flight dates from the trip dates', async () => {
    renderApp('/nuevo-viaje');
    await fillLisbonForm();
    expect(screen.getByLabelText('Fecha de llegada')).toHaveValue('2026-12-11');
    expect(screen.getByLabelText('Fecha del vuelo de vuelta')).toHaveValue('2026-12-13');
    expect(screen.queryByLabelText(/Aerolínea/)).not.toBeInTheDocument();
  });

  it('prepares the prompt from the form and copies it', async () => {
    renderApp('/nuevo-viaje');
    await fillLisbonForm();
    fireEvent.click(screen.getByRole('button', { name: 'Preparar el prompt' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar prompt' }));
    expect(await screen.findByText(/Prompt copiado/)).toBeInTheDocument();
    const [prompt] = writeText.mock.calls[0] ?? [];
    expect(prompt).toContain('- Destino: Lisboa');
    expect(prompt).toContain('Días sin actividades (solo llegada, salida o descanso): 2026-12-11');
    expect(prompt).toContain('"formato": "wayze-plan-v4"');
  });

  it('shows the prompt by hand when copying fails', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    renderApp('/nuevo-viaje');
    await fillLisbonForm();
    fireEvent.click(screen.getByRole('button', { name: 'Preparar el prompt' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar prompt' }));
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole<HTMLTextAreaElement>('textbox').value).toContain(
      '- Destino: Lisboa',
    );
  });

  it('cancels each step back to the previous one, keeping what was entered', async () => {
    renderApp('/nuevo-viaje');
    await reachAnswerStep();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByRole('heading', { name: 'Prompt para tu IA' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByLabelText('Destino')).toHaveValue('Lisboa');
  });

  it('validates the answer, saves the trip and opens it', async () => {
    await planLisbonTrip();
    expect(screen.getByRole('heading', { name: 'Lisboa' })).toBeInTheDocument();
  });

  it('offers a correction only when the answer has errors, and applies what the AI sends back', async () => {
    renderApp('/nuevo-viaje');
    await reachAnswerStep();
    await pasteAnswer(loadV4Plan());
    await screen.findByText('Todo correcto: el viaje está listo.');
    expect(screen.queryByRole('button', { name: 'Generar corrección' })).not.toBeInTheDocument();

    const brokenPlan = loadV4Plan();
    ((brokenPlan.lugares as JsonObject[])[0] ?? {}).categoria = 'atracción';
    await pasteAnswer(brokenPlan);
    const card = await screen.findByRole('article');
    expect(within(card).getByText('Dónde: lugares[0].categoria')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar viaje' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Generar corrección' }));
    expect(await screen.findByText(/Corrección copiada/)).toBeInTheDocument();
    expect(writeText.mock.calls[0]?.[0]).toContain('[lugares[0].categoria]');

    await pasteAnswer({ formato: 'wayze-correccion-v4', lugares: loadV4Plan().lugares });
    fireEvent.click(await screen.findByRole('button', { name: 'Aplicar corrección' }));
    expect(await screen.findByText('Corrección aplicada: lugares.')).toBeInTheDocument();
    expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();
  });

  it('keeps the trip being planned as a draft on the device', async () => {
    const database = createTestDatabase();
    renderApp('/nuevo-viaje', { database });
    await reachAnswerStep();
    await pasteAnswer(loadV4Plan());
    await screen.findByText('Todo correcto: el viaje está listo.');
    cleanup();

    renderApp('/nuevo-viaje', { database });
    expect(await screen.findByRole('heading', { name: 'Respuesta de la IA' })).toBeInTheDocument();
    expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();
  });

  it('forgets the draft once the trip is saved', async () => {
    const { database } = await planLisbonTrip();
    cleanup();
    renderApp('/nuevo-viaje', { database });
    await waitFor(() => {
      expect(screen.getByLabelText('Destino')).toHaveValue('');
    });
  });

  it('explains answers that are not readable JSON', async () => {
    renderApp('/nuevo-viaje');
    await reachAnswerStep();
    // The comma after the format is missing, on line 4 of what was pasted.
    await pasteAnswer(
      ['Aquí tienes:', '{', '  "formato": "wayze-plan-v4"', '  "viaje": {}', '}'].join('\n'),
    );
    expect(await screen.findByText('Línea 4')).toBeInTheDocument();
    await pasteAnswer('Lo siento, no puedo hacerlo.');
    expect(await screen.findByText(/No hay ningún objeto JSON/)).toBeInTheDocument();
  });

  it('asks for the whole answer before applying a correction', async () => {
    renderApp('/nuevo-viaje');
    await reachAnswerStep();
    await pasteAnswer({ formato: 'wayze-correccion-v4', avisos: [] });
    expect(await screen.findByText(/No hay una respuesta anterior/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aplicar corrección' })).not.toBeInTheDocument();
  });

  it('shows no warnings, only a reminder to review the trip', async () => {
    renderApp('/nuevo-viaje');
    await reachAnswerStep();
    const roughPlan = loadV4Plan();
    // A latitude with two decimals is only a warning.
    ((roughPlan.lugares as JsonObject[])[0] ?? {}).lat = 38.72;
    await pasteAnswer(roughPlan);
    expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();
    expect(screen.getByText(/La IA puede equivocarse/)).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.queryByText(/Con avisos/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar viaje' })).toBeEnabled();
  });
});
