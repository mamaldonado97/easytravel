import { z } from 'zod';

/** The web app's Firebase settings (see docs/firebase-setup.md). Public by design. */
export interface FirebaseConfig {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly projectId: string;
  readonly appId: string;
  /**
   * The OAuth "Web client" Firebase created for Google sign-in. With it the app
   * can show the accounts already on the device (Google Identity Services);
   * without it, sign-in falls back to Firebase's popup or redirect.
   */
  readonly googleClientId: string | undefined;
}

const setting = z
  .string()
  .optional()
  .transform((value) => (value === undefined || value.trim() === '' ? undefined : value.trim()));

const environmentSchema = z.object({
  VITE_FIREBASE_API_KEY: setting,
  VITE_FIREBASE_AUTH_DOMAIN: setting,
  VITE_FIREBASE_PROJECT_ID: setting,
  VITE_FIREBASE_APP_ID: setting,
  VITE_FIREBASE_GOOGLE_CLIENT_ID: setting,
});

/** The Firebase settings, or `undefined` if any required one is missing: the app then has no accounts. */
export function readFirebaseConfig(environment: unknown): FirebaseConfig | undefined {
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    return undefined;
  }
  const {
    VITE_FIREBASE_API_KEY: apiKey,
    VITE_FIREBASE_AUTH_DOMAIN: authDomain,
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_APP_ID: appId,
    VITE_FIREBASE_GOOGLE_CLIENT_ID: googleClientId,
  } = parsed.data;
  if (
    apiKey === undefined ||
    authDomain === undefined ||
    projectId === undefined ||
    appId === undefined
  ) {
    return undefined;
  }
  return { apiKey, authDomain, projectId, appId, googleClientId };
}

const FIREBASE_HOSTING_SUFFIXES = ['.web.app', '.firebaseapp.com'];

/**
 * The domain Firebase signs in through. On Firebase Hosting it is the app's own
 * domain, which serves `/__/auth/handler` too: with the default
 * `*.firebaseapp.com`, an iPhone home-screen app keeps the redirect's result in
 * another site's storage, never sees it and returns to the sign-in screen.
 * Elsewhere (local development, tests) the configured domain is kept.
 */
export function resolveAuthDomain(configuredAuthDomain: string, currentHost: string): string {
  const isFirebaseHosting = FIREBASE_HOSTING_SUFFIXES.some((suffix) =>
    currentHost.endsWith(suffix),
  );
  return isFirebaseHosting ? currentHost : configuredAuthDomain;
}
