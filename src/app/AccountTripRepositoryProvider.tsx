import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import type { TripRepository } from '../domain/trip';
import { useAccount } from '../features/account';
import { validateImportText } from '../features/import';
import { TripSharingProvider } from '../features/sharing';
import { TripRepositoryProvider } from '../features/trips';
import type { AccountServices } from '../infrastructure/firebase';

/**
 * Data lives on the device, so queries must run offline too: TanStack Query
 * would otherwise pause them until the network comes back.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { networkMode: 'always', retry: 1, staleTime: Number.POSITIVE_INFINITY },
      mutations: { networkMode: 'always' },
    },
  });
}

interface AccountTripRepositoryProviderProps {
  readonly accountServices: AccountServices | undefined;
  /** The trips kept only on this device: the store without an account. */
  readonly deviceRepository: TripRepository;
  readonly children: ReactNode;
}

const DEVICE_ONLY_KEY = 'deviceOnly';

const parseTrip = (sourceText: string) => validateImportText(sourceText).trip;

/**
 * Signed in, trips live in the account (each account sees only its own and
 * those shared with it); otherwise on this device. Each account, and the
 * device without one, gets its own query cache, so one never shows another's
 * trips, not even for a moment after switching.
 */
export function AccountTripRepositoryProvider({
  accountServices,
  deviceRepository,
  children,
}: AccountTripRepositoryProviderProps) {
  const { state } = useAccount();
  const user = state.status === 'signedIn' ? state.user : undefined;
  // The session hands out a new user object only when the person signs in or out.
  const { accountRepository, sharing, queryClient } = useMemo(
    () => ({
      accountRepository:
        user === undefined || accountServices === undefined
          ? undefined
          : accountServices.createTripRepository({ user, parseTrip }),
      sharing:
        user === undefined || accountServices === undefined
          ? undefined
          : accountServices.createTripSharing(user),
      queryClient: createQueryClient(),
    }),
    [accountServices, user],
  );

  return (
    <QueryClientProvider client={queryClient}>
      {/* Remounted per account: query hooks keep the client they started with. */}
      <TripRepositoryProvider
        key={user?.uid ?? DEVICE_ONLY_KEY}
        repository={accountRepository ?? deviceRepository}
        deviceRepository={accountRepository === undefined ? undefined : deviceRepository}
      >
        <TripSharingProvider sharing={sharing}>{children}</TripSharingProvider>
      </TripRepositoryProvider>
    </QueryClientProvider>
  );
}
