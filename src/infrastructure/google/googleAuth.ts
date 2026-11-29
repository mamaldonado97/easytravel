import { z } from 'zod';
import { fail, succeed, type Result } from '../../shared/lib';
import { GOOGLE_DRIVE_FILE_SCOPE } from './googleConfig';

const GOOGLE_IDENTITY_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const TOKEN_STORAGE_KEY = 'easytravel.googleAccessToken';
const MILLISECONDS_PER_SECOND = 1000;
// Renew a little before Google's expiry so a request never leaves with a token about to die.
const EXPIRY_MARGIN_MILLISECONDS = 60_000;

export type ConnectFailure = 'cancelled' | 'unavailable';

/** The Google account connection, as the rest of the app sees it. */
export interface GoogleAuthSession {
  /** A valid access token, or `undefined` if the user has to connect (no popup is opened). */
  getAccessToken(): Promise<string | undefined>;
  /** Opens Google's consent popup. Call it from a click, or the browser may block the popup. */
  connect(): Promise<Result<void, ConnectFailure>>;
  disconnect(): void;
  isConnected(): boolean;
  subscribe(listener: () => void): () => void;
}

const storedTokenSchema = z.object({ accessToken: z.string(), expiresAt: z.number() });
type StoredToken = z.infer<typeof storedTokenSchema>;

const tokenResponseSchema = z.object({
  access_token: z.string().optional(),
  expires_in: z.union([z.number(), z.string()]).optional(),
  error: z.string().optional(),
});

/** The part of Google Identity Services' token client the app uses. */
interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string }): void;
}

interface TokenClientConfig {
  client_id: string;
  scope: string;
  callback: (response: unknown) => void;
  error_callback: (error: unknown) => void;
}

type TokenClientFactory = (config: TokenClientConfig) => TokenClient;

function findTokenClientFactory(): TokenClientFactory | undefined {
  const google: unknown = Reflect.get(window, 'google');
  const accounts: unknown =
    typeof google === 'object' && google !== null ? Reflect.get(google, 'accounts') : undefined;
  const oauth2: unknown =
    typeof accounts === 'object' && accounts !== null ? Reflect.get(accounts, 'oauth2') : undefined;
  const initTokenClient: unknown =
    typeof oauth2 === 'object' && oauth2 !== null
      ? Reflect.get(oauth2, 'initTokenClient')
      : undefined;
  return typeof initTokenClient === 'function'
    ? (config) =>
        (initTokenClient as (config: TokenClientConfig) => TokenClient).call(oauth2, config)
    : undefined;
}

let scriptLoading: Promise<boolean> | undefined;

function loadIdentityScript(): Promise<boolean> {
  scriptLoading ??= new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = GOOGLE_IDENTITY_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      resolve(true);
    };
    script.onerror = () => {
      scriptLoading = undefined;
      resolve(false);
    };
    document.head.append(script);
  });
  return scriptLoading;
}

function readStoredToken(): StoredToken | undefined {
  try {
    const parsed = storedTokenSchema.safeParse(
      JSON.parse(sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? 'null'),
    );
    return parsed.success && parsed.data.expiresAt > Date.now() ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function toStoredToken(response: unknown): StoredToken | undefined {
  const parsed = tokenResponseSchema.safeParse(response);
  if (
    !parsed.success ||
    parsed.data.access_token === undefined ||
    parsed.data.error !== undefined
  ) {
    return undefined;
  }
  const lifetimeSeconds = Number(parsed.data.expires_in ?? 0);
  return {
    accessToken: parsed.data.access_token,
    expiresAt: Date.now() + lifetimeSeconds * MILLISECONDS_PER_SECOND - EXPIRY_MARGIN_MILLISECONDS,
  };
}

/**
 * OAuth with Google Identity Services' token model: the browser gets a
 * short-lived access token for `drive.file`, with no backend. The token is
 * kept in memory and in sessionStorage, so it survives a reload but not
 * closing the tab.
 */
export function createGoogleAuthSession(clientId: string): GoogleAuthSession {
  let token = readStoredToken();
  const listeners = new Set<() => void>();
  void loadIdentityScript();

  function setToken(newToken: StoredToken | undefined) {
    token = newToken;
    if (newToken === undefined) {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(newToken));
    }
    listeners.forEach((listener) => {
      listener();
    });
  }

  function getValidToken(): StoredToken | undefined {
    if (token !== undefined && token.expiresAt <= Date.now()) {
      setToken(undefined);
    }
    return token;
  }

  return {
    getAccessToken: () => Promise.resolve(getValidToken()?.accessToken),
    isConnected: () => getValidToken() !== undefined,
    connect: async () => {
      const createTokenClient =
        findTokenClientFactory() ??
        ((await loadIdentityScript()) ? findTokenClientFactory() : undefined);
      if (createTokenClient === undefined) {
        return fail('unavailable');
      }
      return new Promise((resolve) => {
        const client = createTokenClient({
          client_id: clientId,
          scope: GOOGLE_DRIVE_FILE_SCOPE,
          callback: (response) => {
            const newToken = toStoredToken(response);
            setToken(newToken);
            resolve(newToken === undefined ? fail('cancelled') : succeed(undefined));
          },
          error_callback: () => {
            resolve(fail('cancelled'));
          },
        });
        client.requestAccessToken({ prompt: '' });
      });
    },
    disconnect: () => {
      setToken(undefined);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
