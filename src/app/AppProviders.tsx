import type { ReactNode } from 'react';
import { AccountProvider } from '../features/account';
import { ImportDraftStoreProvider } from '../features/import';
import { AccountTripRepositoryProvider } from './AccountTripRepositoryProvider';
import type { AppDependencies } from './appDependencies';

interface AppProvidersProps {
  readonly dependencies: AppDependencies;
  readonly children: ReactNode;
}

export function AppProviders({ dependencies, children }: AppProvidersProps) {
  return (
    <AccountProvider services={dependencies.accountServices}>
      <AccountTripRepositoryProvider
        accountServices={dependencies.accountServices}
        deviceRepository={dependencies.tripRepository}
      >
        <ImportDraftStoreProvider store={dependencies.importDraftStore}>
          {children}
        </ImportDraftStoreProvider>
      </AccountTripRepositoryProvider>
    </AccountProvider>
  );
}
