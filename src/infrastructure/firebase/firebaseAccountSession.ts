import type { FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { fail, succeed, type Result } from '../../shared/lib';
import type { AccountSession, AccountState, SignInFailure } from './accountSession';

const CANCELLED_ERRORS = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]);
const BLOCKED_ERRORS = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
]);
const NETWORK_ERRORS = new Set(['auth/network-request-failed']);

function toFailure(error: unknown): SignInFailure {
  const code: unknown =
    typeof error === 'object' && error !== null ? Reflect.get(error, 'code') : undefined;
  if (typeof code === 'string' && CANCELLED_ERRORS.has(code)) {
    return 'cancelled';
  }
  if (typeof code === 'string' && BLOCKED_ERRORS.has(code)) {
    return 'blocked';
  }
  return typeof code === 'string' && NETWORK_ERRORS.has(code) ? 'network' : 'unavailable';
}

function toState(user: User | null): AccountState {
  if (user?.email === null || user?.email === undefined) {
    return { status: 'signedOut' };
  }
  return {
    status: 'signedIn',
    user: {
      uid: user.uid,
      email: user.email.toLowerCase(),
      displayName: user.displayName ?? undefined,
      photoUrl: user.photoURL ?? undefined,
    },
  };
}

/**
 * Installed iOS web apps cannot open popups reliably; there the Google page
 * is opened as a redirect instead (it needs the app and Firebase's auth
 * handler on the same domain, as on Firebase Hosting).
 */
export function isInstalledIosApp(): boolean {
  return Reflect.get(navigator, 'standalone') === true;
}

async function attempt(signIn: () => Promise<unknown>): Promise<Result<void, SignInFailure>> {
  try {
    await signIn();
    return succeed(undefined);
  } catch (error) {
    return fail(toFailure(error));
  }
}

/**
 * Firebase Authentication with Google. The session is kept in IndexedDB and
 * Firebase renews it by itself, so the user stays signed in across visits.
 */
export function createFirebaseAccountSession(app: FirebaseApp): AccountSession {
  const auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  let state: AccountState = { status: 'loading' };
  const listeners = new Set<() => void>();

  onAuthStateChanged(auth, (user) => {
    state = toState(user);
    listeners.forEach((listener) => {
      listener();
    });
  });
  // Completes a sign-in that left the app through a redirect; errors surface as "signed out".
  void getRedirectResult(auth).catch(() => undefined);

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    signInWithGoogleIdToken: (idToken) =>
      attempt(() => signInWithCredential(auth, GoogleAuthProvider.credential(idToken))),
    signInWithGooglePage: () =>
      attempt(() =>
        isInstalledIosApp() ? signInWithRedirect(auth, provider) : signInWithPopup(auth, provider),
      ),
    signOut: () => signOut(auth),
  };
}
