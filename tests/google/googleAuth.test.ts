import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createGoogleAuthSession,
  GOOGLE_DRIVE_FILE_SCOPE,
  readGoogleConfig,
} from '../../src/infrastructure/google';

interface TokenClientConfig {
  client_id: string;
  scope: string;
  callback: (response: unknown) => void;
  error_callback: (error: unknown) => void;
}

let lastConfig: TokenClientConfig | undefined;
const requestAccessToken = vi.fn();

function installGoogleIdentityServices() {
  vi.stubGlobal('google', {
    accounts: {
      oauth2: {
        initTokenClient: (config: TokenClientConfig) => {
          lastConfig = config;
          return { requestAccessToken };
        },
      },
    },
  });
}

beforeEach(() => {
  sessionStorage.clear();
  lastConfig = undefined;
  installGoogleIdentityServices();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-29T10:00:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('Google auth session', () => {
  it('asks for drive.file and keeps the token until it expires', async () => {
    const session = createGoogleAuthSession('client-123');
    const listener = vi.fn();
    session.subscribe(listener);
    expect(session.isConnected()).toBe(false);

    const connecting = session.connect();
    expect(lastConfig?.client_id).toBe('client-123');
    expect(lastConfig?.scope).toBe(GOOGLE_DRIVE_FILE_SCOPE);
    expect(requestAccessToken).toHaveBeenCalledWith({ prompt: '' });
    lastConfig?.callback({ access_token: 'token-1', expires_in: 3599 });

    expect(await connecting).toEqual({ ok: true, value: undefined });
    expect(session.isConnected()).toBe(true);
    expect(await session.getAccessToken()).toBe('token-1');
    expect(listener).toHaveBeenCalled();

    // A reload in the same tab keeps the connection…
    expect(await createGoogleAuthSession('client-123').getAccessToken()).toBe('token-1');
    // …until the token is about to expire.
    vi.setSystemTime(new Date('2026-11-29T10:59:30Z'));
    expect(await session.getAccessToken()).toBeUndefined();
    expect(session.isConnected()).toBe(false);
  });

  it('reports a closed or refused popup', async () => {
    const session = createGoogleAuthSession('client-123');
    const refused = session.connect();
    lastConfig?.callback({ error: 'access_denied' });
    expect(await refused).toEqual({ ok: false, error: 'cancelled' });
    const closed = session.connect();
    lastConfig?.error_callback({ type: 'popup_closed' });
    expect(await closed).toEqual({ ok: false, error: 'cancelled' });
  });

  it('forgets the token on disconnect', async () => {
    const session = createGoogleAuthSession('client-123');
    const connecting = session.connect();
    lastConfig?.callback({ access_token: 'token-1', expires_in: '3599' });
    await connecting;
    const unsubscribe = session.subscribe(vi.fn());
    session.disconnect();
    unsubscribe();
    expect(session.isConnected()).toBe(false);
    expect(sessionStorage.length).toBe(0);
  });

  it('ignores a corrupt stored token', async () => {
    sessionStorage.setItem('easytravel.googleAccessToken', '{no es json');
    expect(await createGoogleAuthSession('client-123').getAccessToken()).toBeUndefined();
  });

  it('fails when Google Identity Services cannot load', async () => {
    vi.stubGlobal('google', undefined);
    const session = createGoogleAuthSession('client-123');
    const connecting = session.connect();
    const script = document.head.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    script?.dispatchEvent(new Event('error'));
    expect(await connecting).toEqual({ ok: false, error: 'unavailable' });
  });
});

describe('readGoogleConfig', () => {
  it('needs a client id; the other values are optional', () => {
    expect(readGoogleConfig({})).toBeUndefined();
    expect(readGoogleConfig({ VITE_GOOGLE_CLIENT_ID: '  ' })).toBeUndefined();
    expect(readGoogleConfig({ VITE_GOOGLE_CLIENT_ID: ' id.apps.googleusercontent.com ' })).toEqual({
      clientId: 'id.apps.googleusercontent.com',
      apiKey: undefined,
      projectNumber: undefined,
    });
    expect(
      readGoogleConfig({
        VITE_GOOGLE_CLIENT_ID: 'id',
        VITE_GOOGLE_API_KEY: 'key',
        VITE_GOOGLE_PROJECT_NUMBER: '123',
      }),
    ).toEqual({ clientId: 'id', apiKey: 'key', projectNumber: '123' });
    expect(readGoogleConfig(null)).toBeUndefined();
  });
});
