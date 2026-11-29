import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from './renderApp';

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
});
