import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSectionText, setCell } from '../fixtures/mutateFixture';
import { lisbonText } from '../fixtures/lisbonTrip';
import { createTestDatabase, renderApp } from './renderApp';

const brokenText = setCell(lisbonText, {
  section: 'lugares',
  rowNumber: 1,
  column: 'lat',
  value: '38,719209',
});
const lugaresCorrection = getSectionText(lisbonText, 'lugares');

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

afterEach(() => {
  vi.clearAllMocks();
});

async function pasteText(text: string) {
  fireEvent.change(await screen.findByLabelText('Respuesta de la IA'), { target: { value: text } });
}

describe('import screen', () => {
  it('starts empty, inviting to paste', async () => {
    renderApp('/importar');
    expect(await screen.findByText(/la validación aparecerá aquí/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar viaje' })).toBeDisabled();
  });

  it('shows the layer summary and one card per issue, and blocks saving', async () => {
    renderApp('/importar');
    await pasteText(brokenText);
    const layers = within(await screen.findByRole('region', { name: 'Validación por capas' }));
    expect(layers.getByText(/Con errores · 1 error/)).toBeInTheDocument();
    expect(layers.getAllByText('Sin comprobar')).toHaveLength(2);
    const card = screen.getByRole('article');
    expect(within(card).getByText('Error')).toBeInTheDocument();
    expect(within(card).getByText('Sección lugares · Fila 1 · Columna lat')).toBeInTheDocument();
    expect(within(card).getByText('38,719209')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar viaje' })).toBeDisabled();
  });

  it('copies the correction request for the AI', async () => {
    renderApp('/importar');
    await pasteText(brokenText);
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar corrección para la IA' }));
    expect(await screen.findByText(/Copiado/)).toBeInTheDocument();
    const [message] = writeText.mock.calls[0] ?? [];
    expect(message).toContain('[sección lugares · fila 1 · columna lat]');
    expect(message).toContain('Corrige solo estos errores');
  });

  it('offers the text by hand when copying fails', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    renderApp('/importar');
    await pasteText(brokenText);
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar corrección para la IA' }));
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole<HTMLTextAreaElement>('textbox').value).toContain(
      'Corrige solo estos errores',
    );
  });

  it('keeps the draft on the device and restores it later', async () => {
    const database = createTestDatabase();
    renderApp('/importar', { database });
    await pasteText(brokenText);
    expect(await screen.findByText('Borrador guardado en este dispositivo')).toBeInTheDocument();
    cleanup();
    renderApp('/importar', { database });
    await waitFor(() => {
      expect(screen.getByLabelText('Respuesta de la IA')).toHaveValue(brokenText);
    });
  });

  it('applies a correction to the draft and then allows saving', async () => {
    renderApp('/importar');
    await pasteText(brokenText);
    await screen.findByText('Borrador guardado en este dispositivo');
    await pasteText(lugaresCorrection);
    expect(await screen.findByText(/Has pegado una corrección/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar corrección al borrador' }));
    expect(await screen.findByText('Corrección aplicada: lugares.')).toBeInTheDocument();
    expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar viaje' })).toBeEnabled();
  });

  it('explains that a correction needs a draft first', async () => {
    renderApp('/importar');
    await pasteText(lugaresCorrection);
    expect(await screen.findByText(/No hay un borrador/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Aplicar corrección al borrador' }),
    ).not.toBeInTheDocument();
  });

  it('discards the draft', async () => {
    renderApp('/importar');
    await pasteText(brokenText);
    fireEvent.click(await screen.findByRole('button', { name: 'Descartar borrador' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Respuesta de la IA')).toHaveValue('');
      expect(screen.queryByRole('button', { name: 'Descartar borrador' })).not.toBeInTheDocument();
    });
  });

  it('shows warnings without blocking the trip', async () => {
    renderApp('/importar');
    await pasteText(
      setCell(lisbonText, {
        section: 'guia',
        rowNumber: 1,
        column: 'texto',
        value: 'Texto corto.',
      }),
    );
    const card = await screen.findByRole('article');
    expect(within(card).getByText('Aviso')).toBeInTheDocument();
    expect(screen.getByText(/Con avisos · 1 aviso/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar viaje' })).toBeEnabled();
  });
});
