import type { ReactNode } from 'react';
import { AccountProvider } from '../features/account';
import { ImportDraftStoreProvider } from '../features/import';
import { SpreadsheetPickerProvider } from '../features/sharing';
import { GoogleConnectionProvider } from '../features/trips';
import { AccountTripRepositoryProvider } from './AccountTripRepositoryProvider';
import type { AppDependencies } from './appDependencies';

interface AppProvidersProps {
  readonly dependencies: AppDependencies;
  readonly children: ReactNode;
}

export function AppProviders({ dependencies, children }: AppProvidersProps) {
  return (
    <AccountProvider services={dependencies.accountServices}>
      <GoogleConnectionProvider session={dependencies.googleAuth}>
        <AccountTripRepositoryProvider
          accountServices={dependencies.accountServices}
          deviceRepository={dependencies.tripRepository}
        >
          <SpreadsheetPickerProvider picker={dependencies.googlePicker}>
            <ImportDraftStoreProvider store={dependencies.importDraftStore}>
              {children}
            </ImportDraftStoreProvider>
          </SpreadsheetPickerProvider>
        </AccountTripRepositoryProvider>
      </GoogleConnectionProvider>
    </AccountProvider>
  );
}
