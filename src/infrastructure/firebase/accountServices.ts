import { initializeApp } from 'firebase/app';
import type { AccountSession } from './accountSession';
import { createFirebaseAccountSession } from './firebaseAccountSession';
import type { FirebaseConfig } from './firebaseConfig';
import { createGoogleAccountPicker, type GoogleAccountPicker } from './googleAccountPicker';

/** Everything the app needs for accounts, built from the Firebase settings. */
export interface AccountServices {
  readonly session: AccountSession;
  /** Absent without `VITE_FIREBASE_GOOGLE_CLIENT_ID`: then only the Google page sign-in is offered. */
  readonly createAccountPicker:
    ((onIdToken: (idToken: string) => void) => GoogleAccountPicker) | undefined;
}

export function createAccountServices(config: FirebaseConfig): AccountServices {
  const app = initializeApp({
    apiKey: config.apiKey,
    authDomain: config.authDomain,
    projectId: config.projectId,
    appId: config.appId,
  });
  const { googleClientId } = config;
  return {
    session: createFirebaseAccountSession(app),
    createAccountPicker:
      googleClientId === undefined
        ? undefined
        : (onIdToken) => createGoogleAccountPicker({ clientId: googleClientId, onIdToken }),
  };
}
