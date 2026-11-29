import { createContext, use, useMemo, type ReactNode } from 'react';
import type { TripRepository } from '../../../domain/trip';

interface TripRepositoryContextValue {
  readonly repository: TripRepository;
  /**
   * The trips kept only on this device, when `repository` is the user's
   * account; they can be uploaded to it. `undefined` without an account.
   */
  readonly deviceRepository: TripRepository | undefined;
}

const TripRepositoryContext = createContext<TripRepositoryContextValue | undefined>(undefined);

interface TripRepositoryProviderProps {
  readonly repository: TripRepository;
  readonly deviceRepository?: TripRepository | undefined;
  readonly children: ReactNode;
}

/** Makes the trip storage available to every screen; tests pass an in-memory one. */
export function TripRepositoryProvider({
  repository,
  deviceRepository,
  children,
}: TripRepositoryProviderProps) {
  const value = useMemo(() => ({ repository, deviceRepository }), [repository, deviceRepository]);
  return <TripRepositoryContext value={value}>{children}</TripRepositoryContext>;
}

function useTripRepositoryContext(): TripRepositoryContextValue {
  const value = use(TripRepositoryContext);
  if (value === undefined) {
    throw new Error('useTripRepository must be used inside a TripRepositoryProvider');
  }
  return value;
}

export function useTripRepository(): TripRepository {
  return useTripRepositoryContext().repository;
}

/** The device-only trips while signed in, or `undefined` when trips already live on the device. */
export function useDeviceTripRepository(): TripRepository | undefined {
  return useTripRepositoryContext().deviceRepository;
}

/** Whether new trips are saved in the user's account. */
export function useIsSavingToAccount(): boolean {
  return useTripRepositoryContext().deviceRepository !== undefined;
}
