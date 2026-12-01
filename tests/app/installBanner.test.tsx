import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeAccountServices } from '../fakes/fakeAccount';
import { renderApp } from './renderApp';

const IPHONE_CHROME_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
// In-app web views such as WhatsApp's or Gmail's leave "Safari/" out of the user agent.
const IPHONE_IN_APP_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';

function mockUserAgent(userAgent: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
}

function dispatchInstallPrompt(outcome: 'accepted' | 'dismissed') {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  const prompt = vi.fn(() => Promise.resolve());
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome }) });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('install banner', () => {
  it('stays hidden until the browser offers installation', async () => {
    renderApp('/');
    await screen.findByRole('heading', { name: 'Mis viajes' });
    expect(
      screen.queryByRole('complementary', { name: 'Instalar la app' }),
    ).not.toBeInTheDocument();
  });

  it('offers the browser install prompt and hides once installed', async () => {
    renderApp('/');
    await screen.findByRole('heading', { name: 'Mis viajes' });
    const { event, prompt } = dispatchInstallPrompt('accepted');
    expect(event.defaultPrevented).toBe(true);
    fireEvent.click(await screen.findByRole('button', { name: 'Instalar' }));
    expect(prompt).toHaveBeenCalled();
    await waitFor(() => {
      expect(
        screen.queryByRole('complementary', { name: 'Instalar la app' }),
      ).not.toBeInTheDocument();
    });
  });

  it('can be dismissed for good', async () => {
    renderApp('/');
    await screen.findByRole('heading', { name: 'Mis viajes' });
    dispatchInstallPrompt('dismissed');
    fireEvent.click(await screen.findByRole('button', { name: 'Ahora no' }));
    expect(
      screen.queryByRole('complementary', { name: 'Instalar la app' }),
    ).not.toBeInTheDocument();
    expect(localStorage.getItem('easytravel.installPromptDismissed')).toBe('true');
  });

  it('explains how to add the app on iOS', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
    );
    renderApp('/');
    expect(await screen.findByText(/Añadir a pantalla de inicio/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Entendido' }));
    expect(screen.queryByText(/Añadir a pantalla de inicio/)).not.toBeInTheDocument();
  });

  it('hides when the app is already running installed', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone)');
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    renderApp('/');
    await screen.findByRole('heading', { name: 'Mis viajes' });
    expect(screen.queryByText(/Añadir a pantalla de inicio/)).not.toBeInTheDocument();
    Reflect.deleteProperty(navigator, 'standalone');
  });

  it('asks to open the app in Safari from another iOS browser and copies the link', async () => {
    mockUserAgent(IPHONE_CHROME_USER_AGENT);
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderApp('/');
    expect(await screen.findByText(/solo se puede instalar desde Safari/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copiar enlace' }));
    expect(await screen.findByText('Enlace copiado. Pégalo en Safari.')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/`);
  });

  it('tells how to copy the link by hand when the clipboard fails', async () => {
    mockUserAgent(IPHONE_CHROME_USER_AGENT);
    const writeText = vi.fn(() => Promise.reject(new Error('denied')));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar enlace' }));
    expect(await screen.findByText(/Copia la dirección de la barra/)).toBeInTheDocument();
  });

  it('treats an in-app web view as another browser', async () => {
    mockUserAgent(IPHONE_IN_APP_USER_AGENT);
    renderApp('/');
    expect(await screen.findByText(/solo se puede instalar desde Safari/)).toBeInTheDocument();
  });

  it('also shows on the welcome screen, before signing in', async () => {
    mockUserAgent(IPHONE_IN_APP_USER_AGENT);
    const { services } = createFakeAccountServices();
    renderApp('/', { accountServices: services });
    expect(await screen.findByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Instalar la app' })).toBeInTheDocument();
  });
});
