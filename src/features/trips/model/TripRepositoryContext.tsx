import { createContext, use, type ReactNode } from 'react';
import type { TripRepository } from '../../../domain/trip';

const TripRepositoryContext = createContext<TripRepository | undefined>(undefined);

interface TripRepositoryProviderProps {
  readonly repository: TripRepository;
  readonly children: ReactNode;
}

/** Makes the trip storage available to every screen; tests pass an in-memory one. */
export function TripRepositoryProvider({ repository, children }: TripRepositoryProviderProps) {
  return <TripRepositoryContext value={repository}>{children}</TripRepositoryContext>;
}

export function useTripRepository(): TripRepository {
  const repository = use(TripRepositoryContext);
  if (repository === undefined) {
    throw new Error('useTripRepository must be used inside a TripRepositoryProvider');
  }
  return repository;
}
