import { Navigate, useParams } from 'react-router';
import { useAccount } from '../../account';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Button, ButtonLink, ErrorState, LoadingState } from '../../../shared/ui';
import { useJoinTrip } from '../model/sharingQueries';

/**
 * Where a share link lands. Signed out, the welcome screen comes first and
 * keeps this URL; after "Continuar sin cuenta", it asks to sign in.
 */
export function JoinTripScreen() {
  const { code = '' } = useParams();
  const account = useAccount();
  const joined = useJoinTrip(code);

  if (account.state.status !== 'signedIn') {
    return (
      <ErrorState title={es.sharing.join.title} message={es.sharing.join.signInFirst}>
        <Button onClick={account.chooseToSignIn}>{es.account.signInWithGoogle}</Button>
      </ErrorState>
    );
  }
  if (joined.data?.ok === true) {
    return <Navigate to={routes.trip(joined.data.value)} replace />;
  }
  if (joined.data?.ok === false) {
    return (
      <ErrorState
        title={es.sharing.join.title}
        message={es.sharing.join.failures[joined.data.error]}
      >
        <ButtonLink to={routes.home()} variant="secondary">
          {es.common.goHome}
        </ButtonLink>
      </ErrorState>
    );
  }
  return <LoadingState />;
}
