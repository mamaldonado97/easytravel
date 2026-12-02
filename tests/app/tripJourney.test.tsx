import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lisbonText } from '../fixtures/lisbonTrip';
import { renderApp } from './renderApp';

// Leaflet needs a real layout engine; the map itself is checked by hand, its data here.
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="leaflet-map">{children}</div>
  ),
  TileLayer: () => null,
  Polyline: () => null,
  Tooltip: () => null,
  Marker: ({ title }: { title: string }) => <span data-testid="marker">{title}</span>,
}));

const speechSynthesisMock = {
  speak: vi.fn(),
  cancel: vi.fn(),
  pause: vi.fn(),
  resume: vi.fn(),
};

class SpeechSynthesisUtteranceMock {
  lang = '';
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}

beforeEach(() => {
  // 13 days before the trip, at 10:00 in Lisbon.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-28T10:00:00Z') });
  vi.stubGlobal('speechSynthesis', speechSynthesisMock);
  vi.stubGlobal('SpeechSynthesisUtterance', SpeechSynthesisUtteranceMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function importLisbonTrip() {
  const app = renderApp('/');
  fireEvent.click(await screen.findByRole('link', { name: 'Importar viaje nuevo' }));
  fireEvent.change(await screen.findByLabelText('Respuesta de la IA'), {
    target: { value: lisbonText },
  });
  expect(await screen.findByText('Todo correcto: el viaje está listo.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Guardar viaje' }));
  await screen.findByRole('heading', { name: 'Lisboa' });
  return app;
}

function getBottomNav() {
  return within(screen.getByRole('navigation', { name: 'Secciones del viaje' }));
}

describe('importing and browsing the Lisbon trip', () => {
  it('imports the fixture and opens its first day', async () => {
    const { router } = await importLisbonTrip();
    expect(router.state.location.pathname).toMatch(/\/viaje\/.+\/dia\/2026-12-11$/);
    expect(screen.getAllByText('Llegada al aeropuerto de Lisboa')).toHaveLength(2);
    // Before the trip, "Siguiente" is the first stop.
    expect(screen.getByText('Siguiente')).toBeInTheDocument();
  });

  it('shows a day with its facts, stops, tags and transfers', async () => {
    await importLisbonTrip();
    fireEvent.click(screen.getByRole('tab', { name: /Día 2/ }));
    const timeline = within(await screen.findByRole('list', { name: 'Paradas del día' }));
    expect(
      timeline.getByRole('link', { name: /Castelo de São Jorge \(exterior\)/ }),
    ).toBeInTheDocument();
    expect(timeline.getAllByText('Exterior').length).toBeGreaterThan(0);
    expect(timeline.getByText('A pie · 15 min · 950 m')).toBeInTheDocument();
    expect(screen.getByText('9:00 a 22:45')).toBeInTheDocument();
    expect(screen.getByText('17:13')).toBeInTheDocument();
  });

  it('explains a place, reads the guide aloud and says whether to pay', async () => {
    await importLisbonTrip();
    fireEvent.click(screen.getByRole('tab', { name: /Día 2/ }));
    fireEvent.click(await screen.findByRole('link', { name: /Castelo de São Jorge \(exterior\)/ }));
    expect(
      await screen.findByRole('heading', { name: 'Castelo de São Jorge', level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText('sáb, 12 dic: 09:00–18:00')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Qué estás viendo' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Un poco de historia' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Leer la explicación completa' }));
    expect(screen.getByRole('heading', { name: 'Un poco de historia' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Ver menos' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Escuchar' }));
    const [utterance] = speechSynthesisMock.speak.mock.calls[0] as [SpeechSynthesisUtteranceMock];
    expect(utterance.lang).toBe('es-ES');
    expect(utterance.text).toContain('Qué estás viendo.');
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(speechSynthesisMock.pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(speechSynthesisMock.resume).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Parar' }));
    expect(screen.getByRole('button', { name: 'Escuchar' })).toBeInTheDocument();

    expect(screen.getByText('Mejor verlo por fuera')).toBeInTheDocument();
    expect(screen.getByText('Entrada de adulto: 17 €')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Museu do Aljube' })).toBeInTheDocument();
    expect(screen.getByText('Hasta Portas do Sol y Santa Luzia')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=Castelo%20de%20S%C3%A3o%20Jorge%2C%20Rua%20de%20Santa%20Cruz%20do%20Castelo%2C%201100-129%20Lisboa',
    );
  });

  it('hides the listen button when the browser cannot speak', async () => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, 'speechSynthesis');
    await importLisbonTrip();
    fireEvent.click(screen.getByRole('tab', { name: /Día 2/ }));
    fireEvent.click(await screen.findByRole('link', { name: /Graça/ }));
    await screen.findByRole('heading', { name: 'Graça', level: 1 });
    expect(screen.queryByRole('button', { name: 'Escuchar' })).not.toBeInTheDocument();
  });

  it('opens a meal like a place to choose among its options; the day shows only the chosen one', async () => {
    const { dependencies } = await importLisbonTrip();
    fireEvent.click(screen.getByRole('tab', { name: /Día 2/ }));
    const breakfast = await screen.findByRole('link', { name: /Desayuno en Martim Moniz/ });
    expect(within(breakfast).getByText('Elegido: Continental')).toBeInTheDocument();
    expect(screen.queryByText(/Doce Mila/)).not.toBeInTheDocument();

    fireEvent.click(breakfast);
    expect(
      await screen.findByRole('heading', { name: 'Desayuno en Martim Moniz', level: 1 }),
    ).toBeInTheDocument();
    const options = within(
      screen.getByRole('list', { name: 'Opciones para Desayuno en Martim Moniz' }),
    );
    expect(options.getAllByRole('article')).toHaveLength(3);
    expect(options.getByRole('button', { name: 'Elegir Continental' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(options.getByRole('link', { name: 'Llamar a Doce Mila' })).toHaveAttribute(
      'href',
      'tel:+351210000102',
    );
    expect(options.getByRole('link', { name: 'Ver Doce Mila en Google Maps' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=Doce%20Mila%2C%20Rua%20da%20Palma%2C%20Lisboa',
    );

    fireEvent.click(options.getByRole('button', { name: 'Elegir Doce Mila' }));
    await waitFor(() => {
      expect(options.getByRole('button', { name: 'Elegir Doce Mila' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
    const [storedTrip] = await dependencies.tripRepository.listTrips();
    expect(storedTrip?.mealSelections).toEqual({ '2-1': 'R02' });

    fireEvent.click(screen.getByRole('link', { name: 'Volver' }));
    const updatedBreakfast = await screen.findByRole('link', { name: /Desayuno en Martim Moniz/ });
    expect(within(updatedBreakfast).getByText('Elegido: Doce Mila')).toBeInTheDocument();
  });

  it('ticks stops off as visited from the day and dims them, following the day in order', async () => {
    const { dependencies } = await importLisbonTrip();
    fireEvent.click(screen.getByRole('tab', { name: /Día 2/ }));
    const toggle = await screen.findByRole('button', { name: 'Marcar Graça como visitada' });
    const getToggle = (title: string) =>
      screen.getByRole('button', { name: `Marcar ${title} como visitada` });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    // Arrivals, departures and the accommodation cannot be ticked off.
    expect(screen.getAllByRole('button', { name: /como visitada$/ })).toHaveLength(12);

    fireEvent.click(toggle);
    await waitFor(() => {
      expect(toggle).toHaveAttribute('aria-pressed', 'true');
    });
    const item = toggle.closest('li');
    expect(item?.className).toMatch(/visited/);
    expect(within(item as HTMLElement).getByText('Visitada')).toBeInTheDocument();
    // The stops before it that day are ticked off too; the ones after are not.
    expect(getToggle('Desayuno en Martim Moniz')).toHaveAttribute('aria-pressed', 'true');
    expect(getToggle('Miradouro da Senhora do Monte')).toHaveAttribute('aria-pressed', 'true');
    expect(getToggle('Castelo de São Jorge (exterior)')).toHaveAttribute('aria-pressed', 'false');
    expect((await dependencies.tripRepository.listTrips())[0]?.visitedStopIds).toEqual([
      '2-1',
      '2-2',
      '2-3',
    ]);

    // Unticking a stop unticks the later ones and keeps the earlier ones.
    fireEvent.click(getToggle('Miradouro da Senhora do Monte'));
    await waitFor(() => {
      expect(toggle).toHaveAttribute('aria-pressed', 'false');
    });
    expect(getToggle('Miradouro da Senhora do Monte')).toHaveAttribute('aria-pressed', 'false');
    expect(getToggle('Desayuno en Martim Moniz')).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers the morning, the afternoon and the whole day in Google Maps', async () => {
    await importLisbonTrip();
    expect(getBottomNav().queryByRole('link', { name: 'Comidas' })).not.toBeInTheDocument();
    fireEvent.click(getBottomNav().getByRole('link', { name: 'Mapa' }));
    expect(await screen.findByRole('heading', { name: 'Mapa del día' })).toBeInTheDocument();
    // Day 1 only has the accommodation located: one marker, no route.
    expect(await screen.findAllByTestId('marker')).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Abrir en Google Maps' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Día 2/ }));
    await waitFor(() => {
      expect(screen.getAllByTestId('marker')).toHaveLength(12);
    });
    const routes = within(screen.getByRole('region', { name: 'Abrir en Google Maps' }));
    const morning = routes.getByRole('link', { name: 'Itinerario de mañana' });
    expect(morning).toHaveAttribute('href', expect.stringContaining('origin=Continental%2C%20Pra'));
    expect(morning).toHaveAttribute(
      'href',
      expect.stringContaining('destination=Taberna%20da%20Baixa'),
    );
    expect(
      routes.getByText('Desayuno en Martim Moniz → Comida en la Baixa · 8 paradas'),
    ).toBeInTheDocument();
    expect(routes.getByRole('link', { name: 'Itinerario de tarde' })).toHaveAttribute(
      'href',
      expect.stringContaining('destination=Cervejaria%20Ramiro'),
    );
    expect(routes.getByText('Comida en la Baixa → Cena · 5 paradas')).toBeInTheDocument();
    // 12 stops are more than the 11 a Google Maps link accepts.
    expect(routes.getByRole('button', { name: 'Itinerario completo' })).toBeDisabled();
    expect(routes.getByText(/Tiene más de 11 paradas/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Día 3/ }));
    const dayThreeRoutes = within(
      await screen.findByRole('region', { name: 'Abrir en Google Maps' }),
    );
    expect(
      await dayThreeRoutes.findByRole('link', { name: 'Itinerario completo' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Desayuno' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/comida\/3-1$/),
    );
  });

  it('summarises budget, notices, days and practical information', async () => {
    await importLisbonTrip();
    fireEvent.click(getBottomNav().getByRole('link', { name: 'Resumen' }));
    expect(
      await screen.findByRole('heading', { name: 'Presupuesto por persona' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^128,20\s€ – 175,20\s€$/)).toBeInTheDocument();
    expect(screen.getByText('Sin vuelos ni alojamiento.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alojamiento' })).toBeInTheDocument();
    expect(screen.getByText('Rua Martim Vaz 80, Lisboa')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&destination=Rua%20Martim%20Vaz%2080%2C%20Lisboa',
    );
    expect(screen.getByText(/Compra online la entrada al claustro/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sáb, 12 dic/ })).toBeInTheDocument();
    expect(
      screen.getByText('Enchufes de tipo F, 230 V, los mismos que en España.'),
    ).toBeInTheDocument();
  });

  it('lists the trip on "Mis viajes" with countdown and reservations, and deletes it', async () => {
    await importLisbonTrip();
    fireEvent.click(screen.getByRole('link', { name: 'Volver' }));
    const card = await screen.findByRole('article');
    expect(within(card).getByText('En 13 días')).toBeInTheDocument();
    expect(within(card).getByText('1 entrada por reservar')).toBeInTheDocument();
    expect(within(card).getByText('20 paradas')).toBeInTheDocument();

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(within(card).getByRole('button', { name: 'Borrar el viaje a Lisboa' }));
    expect(await screen.findByText(/Todavía no tienes viajes/)).toBeInTheDocument();
  });

  it('warns when offline and keeps working from the device copy', async () => {
    await importLisbonTrip();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText(/Sin conexión · datos del/)).toBeInTheDocument();
  });
});

describe('routes that lead nowhere', () => {
  it('reports a trip that is not on this device', async () => {
    renderApp('/viaje/no-existe/dia/2026-12-11');
    expect(await screen.findByText('Este viaje no está en este dispositivo.')).toBeInTheDocument();
  });

  it('reports an unknown page', async () => {
    renderApp('/otra-cosa');
    expect(await screen.findByRole('link', { name: 'Ir a Mis viajes' })).toBeInTheDocument();
  });

  it('sends a date outside the trip, and the bare trip URL, to the day that makes sense', async () => {
    const { router } = await importLisbonTrip();
    const tripPath = router.state.location.pathname.replace(/\/dia\/.*$/, '');
    await act(() => router.navigate(`${tripPath}/dia/2030-01-01`));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${tripPath}/dia/2026-12-11`);
    });
    await act(() => router.navigate(`${tripPath}/mapa/nada`));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${tripPath}/mapa/2026-12-11`);
    });
    await act(() => router.navigate(tripPath));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${tripPath}/dia/2026-12-11`);
    });
  });

  it('reports unknown places and meals inside a trip', async () => {
    const { router } = await importLisbonTrip();
    const tripPath = router.state.location.pathname.replace(/\/dia\/.*$/, '');
    await act(() => router.navigate(`${tripPath}/lugar/L99`));
    expect(await screen.findByText('Este lugar no está en el viaje.')).toBeInTheDocument();
    // 2-2 is a visit, not a meal.
    await act(() => router.navigate(`${tripPath}/comida/2-2`));
    expect(await screen.findByText('Esta comida no está en el viaje.')).toBeInTheDocument();
  });
});
