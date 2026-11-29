import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseAuth = vi.hoisted(() => ({
  authStateListener: undefined as ((user: unknown) => void) | undefined,
  signInWithCredential: vi.fn(() => Promise.resolve({})),
  signInWithPopup: vi.fn(() => Promise.resolve({})),
  signInWithRedirect: vi.fn(() => Promise.resolve()),
  signOut: vi.fn(() => Promise.resolve()),
  getRedirectResult: vi.fn(() => Promise.resolve(null)),
}));

vi.mock('firebase/auth', () => {
  class GoogleAuthProvider {
    static credential(idToken: string) {
      return { providerId: 'google.com', idToken };
    }
    setCustomParameters() {
      return this;
    }
  }
  return {
    GoogleAuthProvider,
    initializeAuth: () => ({ name: 'auth' }),
    indexedDBLocalPersistence: {},
    browserLocalPersistence: {},
    browserPopupRedirectResolver: {},
    onAuthStateChanged: (_auth: unknown, listener: (user: unknown) => void) => {
      firebaseAuth.authStateListener = listener;
      return () => undefined;
    },
    getRedirectResult: firebaseAuth.getRedirectResult,
    signInWithCredential: firebaseAuth.signInWithCredential,
    signInWithPopup: firebaseAuth.signInWithPopup,
    signInWithRedirect: firebaseAuth.signInWithRedirect,
    signOut: firebaseAuth.signOut,
  };
});

vi.mock('firebase/app', () => ({ initializeApp: () => ({ name: 'app' }) }));

const { createAccountServices, createGoogleAccountPicker, readFirebaseConfig } =
  await import('../../src/infrastructure/firebase');

const CONFIG = {
  apiKey: 'key',
  authDomain: 'easytravel.firebaseapp.com',
  projectId: 'easytravel',
  appId: 'app-id',
  googleClientId: 'client.apps.googleusercontent.com',
};

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'standalone');
});

describe('readFirebaseConfig', () => {
  it('needs the four web app values; the Google client id is optional', () => {
    expect(readFirebaseConfig({})).toBeUndefined();
    expect(readFirebaseConfig(null)).toBeUndefined();
    expect(
      readFirebaseConfig({
        VITE_FIREBASE_API_KEY: 'key',
        VITE_FIREBASE_AUTH_DOMAIN: 'easytravel.firebaseapp.com',
        VITE_FIREBASE_PROJECT_ID: 'easytravel',
        VITE_FIREBASE_APP_ID: ' app-id ',
        VITE_FIREBASE_GOOGLE_CLIENT_ID: '',
      }),
    ).toEqual({ ...CONFIG, googleClientId: undefined });
  });
});

describe('Firebase account session', () => {
  it('starts loading, then follows Firebase’s signed-in user', () => {
    const { session } = createAccountServices(CONFIG);
    const listener = vi.fn();
    session.subscribe(listener);
    expect(session.getState()).toEqual({ status: 'loading' });

    firebaseAuth.authStateListener?.({
      uid: 'uid-ana',
      email: 'Ana@Example.com',
      displayName: 'Ana',
      photoURL: null,
    });
    expect(session.getState()).toEqual({
      status: 'signedIn',
      user: { uid: 'uid-ana', email: 'ana@example.com', displayName: 'Ana', photoUrl: undefined },
    });
    firebaseAuth.authStateListener?.(null);
    expect(session.getState()).toEqual({ status: 'signedOut' });
    expect(listener).toHaveBeenCalledTimes(2);
    expect(firebaseAuth.getRedirectResult).toHaveBeenCalled();
  });

  it('signs in with the ID token of the account chosen on the device', async () => {
    const { session } = createAccountServices(CONFIG);
    expect(await session.signInWithGoogleIdToken('id-token')).toEqual({
      ok: true,
      value: undefined,
    });
    expect(firebaseAuth.signInWithCredential).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ idToken: 'id-token' }),
    );
  });

  it('opens Google’s page as a popup in a tab and as a redirect in an installed iPhone app', async () => {
    const { session } = createAccountServices(CONFIG);
    await session.signInWithGooglePage();
    expect(firebaseAuth.signInWithPopup).toHaveBeenCalled();
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    await session.signInWithGooglePage();
    expect(firebaseAuth.signInWithRedirect).toHaveBeenCalled();
  });

  it('turns Firebase errors into simple reasons', async () => {
    const { session } = createAccountServices(CONFIG);
    const failWith = (code: string) => {
      firebaseAuth.signInWithPopup.mockRejectedValueOnce({ code });
      return session.signInWithGooglePage();
    };
    expect(await failWith('auth/popup-closed-by-user')).toEqual({ ok: false, error: 'cancelled' });
    expect(await failWith('auth/popup-blocked')).toEqual({ ok: false, error: 'blocked' });
    expect(await failWith('auth/network-request-failed')).toEqual({ ok: false, error: 'network' });
    expect(await failWith('auth/internal-error')).toEqual({ ok: false, error: 'unavailable' });
  });

  it('signs out', async () => {
    const { session } = createAccountServices(CONFIG);
    await session.signOut();
    expect(firebaseAuth.signOut).toHaveBeenCalled();
  });

  it('offers the device account picker only with a Google client id', () => {
    expect(createAccountServices(CONFIG).createAccountPicker).toBeDefined();
    expect(
      createAccountServices({ ...CONFIG, googleClientId: undefined }).createAccountPicker,
    ).toBeUndefined();
  });
});

describe('Google account picker', () => {
  const identity = {
    initialize: vi.fn(),
    renderButton: vi.fn(),
    prompt: vi.fn(),
  };

  beforeEach(() => {
    vi.stubGlobal('google', { accounts: { id: identity } });
  });

  it('uses FedCM so the browser can show the accounts on the device, and passes on the ID token', async () => {
    const onIdToken = vi.fn();
    const picker = createGoogleAccountPicker({ clientId: 'client-id', onIdToken });
    const container = document.createElement('div');

    expect(await picker.renderButton(container)).toBe(true);
    expect(await picker.promptOneTap()).toBe(true);
    expect(identity.initialize).toHaveBeenCalledTimes(1);
    const [config] = identity.initialize.mock.calls[0] as [Record<string, unknown>];
    expect(config).toMatchObject({
      client_id: 'client-id',
      use_fedcm_for_prompt: true,
      use_fedcm_for_button: true,
      auto_select: false,
    });
    expect(identity.renderButton).toHaveBeenCalledWith(
      container,
      expect.objectContaining({ locale: 'es' }),
    );
    expect(identity.prompt).toHaveBeenCalled();

    const callback = config['callback'] as (response: unknown) => void;
    callback({ credential: 'id-token' });
    callback({ nothing: true });
    expect(onIdToken).toHaveBeenCalledTimes(1);
    expect(onIdToken).toHaveBeenCalledWith('id-token');

    // A picker created later (the screen shown again) reuses Google's setup and receives the token.
    const laterOnIdToken = vi.fn();
    await createGoogleAccountPicker({
      clientId: 'client-id',
      onIdToken: laterOnIdToken,
    }).promptOneTap();
    expect(identity.initialize).toHaveBeenCalledTimes(1);
    callback({ credential: 'second-token' });
    expect(laterOnIdToken).toHaveBeenCalledWith('second-token');
    expect(onIdToken).toHaveBeenCalledTimes(1);
  });

  it('reports that it is not available when Google’s script cannot load', async () => {
    vi.stubGlobal('google', undefined);
    const picker = createGoogleAccountPicker({ clientId: 'client-id', onIdToken: vi.fn() });
    const rendering = picker.renderButton(document.createElement('div'));
    const script = document.head.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    script?.dispatchEvent(new Event('error'));
    expect(await rendering).toBe(false);
  });
});
