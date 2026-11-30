import { createContext, use, type ReactNode } from 'react';
import type { TripSharing } from '../../../domain/trip';

const TripSharingContext = createContext<TripSharing | undefined>(undefined);

interface TripSharingProviderProps {
  /** `undefined` without an account: only account trips can be shared. */
  readonly sharing: TripSharing | undefined;
  readonly children: ReactNode;
}

export function TripSharingProvider({ sharing, children }: TripSharingProviderProps) {
  return <TripSharingContext value={sharing}>{children}</TripSharingContext>;
}

export function useTripSharing(): TripSharing | undefined {
  return use(TripSharingContext);
}
