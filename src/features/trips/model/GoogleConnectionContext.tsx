import { createContext, use, useCallback, useSyncExternalStore, type ReactNode } from 'react';
import type { ConnectFailure, GoogleAuthSession } from '../../../infrastructure/google';
import type { Result } from '../../../shared/lib';

const GoogleConnectionContext = createContext<GoogleAuthSession | undefined>(undefined);

interface GoogleConnectionProviderProps {
  /** `undefined` when Google is not configured. */
  readonly session: GoogleAuthSession | undefined;
  readonly children: ReactNode;
}

export function GoogleConnectionProvider({ session, children }: GoogleConnectionProviderProps) {
  return <GoogleConnectionContext value={session}>{children}</GoogleConnectionContext>;
}

export interface GoogleConnection {
  /** Google is configured for this build. */
  readonly isAvailable: boolean;
  readonly isConnected: boolean;
  readonly connect: () => Promise<Result<void, ConnectFailure | 'unavailable'>>;
}

const noSubscription = () => () => undefined;

/** Whether the user is connected to Google, and a way to connect from a click. */
export function useGoogleConnection(): GoogleConnection {
  const session = use(GoogleConnectionContext);
  const subscribe = useCallback(
    (listener: () => void) =>
      session === undefined ? noSubscription() : session.subscribe(listener),
    [session],
  );
  const isConnected = useSyncExternalStore(
    subscribe,
    () => session?.isConnected() ?? false,
    () => false,
  );
  return {
    isAvailable: session !== undefined,
    isConnected,
    connect: () =>
      session === undefined
        ? Promise.resolve({ ok: false, error: 'unavailable' })
        : session.connect(),
  };
}
