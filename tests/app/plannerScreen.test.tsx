import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadV4Plan, type JsonObject } from '../fixtures/v4Fixture';
import { createTestDatabase, renderApp } from './renderApp';

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

afterEach(() => {
  vi.clearAllMocks();
});

function typeInto(label: string | RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

/** Fills the form with the Lisbon trip of the v4 fixtures. */
async function fillLisbonForm() {
  await screen.findByRole('heading', { name: 'Datos del viaje' });
  typeInto('Destino', 'Lisboa');
  typeInto('Primer día', '2026-12-11');
  typeInto('Último día', '2026-12-13');
  typeInto('Fecha de llegada', '2026-12-11');
  typeInto('Hora de llegada', '23:55');
  typeInto('Aeropuerto de llegada', 'Aeropuerto Humberto Delgado (LIS)');
  typeInto('Fecha del vuelo de vuelta', '2026-12-13');
  typeInto('Hora del vuelo de vuelta', '21:45');
  typeInto('Aeropuerto de salida', 'Aeropuerto Humberto Delgado (LIS)');
  typeInto('Dirección del alojamiento', 'Rua Martim Vaz 80, Lisboa');
  fireEvent.change(screen.getByLabelText('Ritmo'), { target: { value: 'active' } });
  fireEvent.click(screen.getByRole('checkbox', { name: /11 dic/i }));
}

async function reachAnswerStep() {
  await fillLisbonForm();
  fireEvent.click(screen.getByRole('button', { name: 'Preparar el prompt' }));
  await screen.findByRole('heading', { name: 'Prompt para tu IA' });
  fireEvent.click(screen.getByRole('button', { name: 'Ya tengo la respuesta' }));
  await screen.findByRole('heading', { name: 'Respuesta de la IA' });
}

async function pasteAnswer(answer: unknown) {
  fireEvent.change(await screen.findByLabelText('Respuesta de la IA'), {
    target: { value: typeof answer === 'string' ? answer : JSON.stringify(answer, null, 2) },
  });
}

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

  it('validates the answer, saves the trip and opens it', async () => {
    renderApp('/nuevo-viaje');
    await reachAnswerStep();
    await pasteAnswer(loadV4Plan());
    expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar viaje' }));
    expect(await screen.findByRole('heading', { name: 'Lisboa' })).toBeInTheDocument();
  });

  it('shows where each error is, and applies the correction the AI sends back', async () => {
    renderApp('/nuevo-viaje');
    await reachAnswerStep();
    const brokenPlan = loadV4Plan();
    ((brokenPlan.lugares as JsonObject[])[0] ?? {}).categoria = 'atracción';
    await pasteAnswer(brokenPlan);
    const card = await screen.findByRole('article');
    expect(within(card).getByText('Dónde: lugares[0].categoria')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar viaje' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Copiar corrección para la IA' }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalled();
    });
    expect(writeText.mock.calls[0]?.[0]).toContain('[lugares[0].categoria]');

    await pasteAnswer({ formato: 'wayze-correccion-v4', lugares: loadV4Plan().lugares });
    fireEvent.click(await screen.findByRole('button', { name: 'Aplicar corrección' }));
    expect(await screen.findByText('Corrección aplicada: lugares.')).toBeInTheDocument();
    expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();
  });

  it('keeps the trip being planned as a draft, and starts again on request', async () => {
    const database = createTestDatabase();
    renderApp('/nuevo-viaje', { database });
    await reachAnswerStep();
    await pasteAnswer(loadV4Plan());
    await screen.findByText('Todo correcto: el viaje está listo.');
    cleanup();

    renderApp('/nuevo-viaje', { database });
    expect(await screen.findByRole('heading', { name: 'Respuesta de la IA' })).toBeInTheDocument();
    expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Volver al prompt' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar los datos del viaje' }));
    expect(await screen.findByLabelText('Destino')).toHaveValue('Lisboa');

    fireEvent.click(screen.getByRole('button', { name: 'Empezar de nuevo' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Destino')).toHaveValue('');
    });
  });
});
