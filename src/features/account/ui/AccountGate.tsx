import type { ReactNode } from 'react';
import { LoadingState } from '../../../shared/ui';
import { useAccount } from '../model/AccountContext';
import { WelcomeScreen } from './WelcomeScreen';

interface AccountGateProps {
  readonly children: ReactNode;
}

/**
 * Shows the welcome screen until the user signs in or chooses to go on
 * without an account. Builds without Firebase go straight to the app.
 */
export function AccountGate({ children }: AccountGateProps) {
  const account = useAccount();
  if (!account.isAvailable || account.hasChosenDeviceOnly) {
    return children;
  }
  if (account.state.status === 'loading') {
    return <LoadingState />;
  }
  return account.state.status === 'signedIn' ? children : <WelcomeScreen />;
}
