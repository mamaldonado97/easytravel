import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { AccountProvider } from '../features/account';
import { ImportDraftStoreProvider } from '../features/import';
import { SpreadsheetPickerProvider } from '../features/sharing';
import { GoogleConnectionProvider, TripRepositoryProvider } from '../features/trips';
import type { AppDependencies } from './appDependencies';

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

interface AppProvidersProps {
  readonly dependencies: AppDependencies;
  readonly queryClient?: QueryClient;
  readonly children: ReactNode;
}

export function AppProviders({ dependencies, queryClient, children }: AppProvidersProps) {
  const [client] = useState(() => queryClient ?? createQueryClient());
  return (
    <QueryClientProvider client={client}>
      <AccountProvider services={dependencies.accountServices}>
        <GoogleConnectionProvider session={dependencies.googleAuth}>
          <TripRepositoryProvider repository={dependencies.tripRepository}>
            <SpreadsheetPickerProvider picker={dependencies.googlePicker}>
              <ImportDraftStoreProvider store={dependencies.importDraftStore}>
                {children}
              </ImportDraftStoreProvider>
            </SpreadsheetPickerProvider>
          </TripRepositoryProvider>
        </GoogleConnectionProvider>
      </AccountProvider>
    </QueryClientProvider>
  );
}
