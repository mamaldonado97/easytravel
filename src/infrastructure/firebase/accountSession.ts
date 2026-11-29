import type { Result } from '../../shared/lib';

export interface AccountUser {
  readonly uid: string;
  readonly email: string;
  readonly displayName: string | undefined;
  readonly photoUrl: string | undefined;
}

export type AccountState =
  | { readonly status: 'loading' }
  | { readonly status: 'signedOut' }
  | { readonly status: 'signedIn'; readonly user: AccountUser };

export type SignInFailure = 'cancelled' | 'blocked' | 'network' | 'unavailable';

/**
 * The user's account, as the rest of the app sees it. The real one is
 * Firebase Authentication; tests use an in-memory fake.
 */
export interface AccountSession {
  getState(): AccountState;
  subscribe(listener: () => void): () => void;
  /** Signs in with a Google ID token from the device's account picker (Google Identity Services). */
  signInWithGoogleIdToken(idToken: string): Promise<Result<void, SignInFailure>>;
  /** Signs in through a Google page: a popup in a browser tab, a redirect in an installed iOS app. */
  signInWithGooglePage(): Promise<Result<void, SignInFailure>>;
  signOut(): Promise<void>;
}
