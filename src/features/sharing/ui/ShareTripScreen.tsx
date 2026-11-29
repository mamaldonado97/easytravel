import { useId, useState, type SubmitEvent } from 'react';
import type { ShareRole, ShareTripFailure, StoredTrip } from '../../../domain/trip';
import { useCurrentTrip, useGoogleConnection } from '../../trips';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Button, Card, EmptyState, LoadingState, ScreenHeader } from '../../../shared/ui';
import { useShareTrip, useTripShares } from '../model/sharingQueries';
import styles from './sharing.module.css';

const SHARE_ROLES: readonly ShareRole[] = ['reader', 'writer'];

function describeFailure(failure: ShareTripFailure): string {
  return failure === 'invalidEmail' || failure === 'notInGoogleSheet'
    ? es.sharing.failures[failure]
    : es.sync.failures[failure];
}

function ShareForm({ tripId }: { readonly tripId: string }) {
  const shareTrip = useShareTrip();
  const [emailAddress, setEmailAddress] = useState('');
  const [role, setRole] = useState<ShareRole>('writer');
  const [sharedWith, setSharedWith] = useState<string | undefined>();
  const emailId = useId();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSharedWith(undefined);
    shareTrip.mutate(
      { tripId, emailAddress, role },
      {
        onSuccess: (result) => {
          if (result.ok) {
            setSharedWith(emailAddress.trim());
            setEmailAddress('');
          }
        },
      },
    );
  }

  const failure = shareTrip.data?.ok === false ? shareTrip.data.error : undefined;
  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor={emailId} className={styles.label}>
        {es.sharing.emailLabel}
      </label>
      <input
        id={emailId}
        className={styles.input}
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        placeholder={es.sharing.emailPlaceholder}
        value={emailAddress}
        onChange={(event) => {
          setEmailAddress(event.target.value);
        }}
      />
      <fieldset className={styles.roles}>
        <legend className={styles.label}>{es.sharing.roleLegend}</legend>
        {SHARE_ROLES.map((shareRole) => (
          <label key={shareRole} className={styles.role}>
            <input
              type="radio"
              name="share-role"
              value={shareRole}
              checked={role === shareRole}
              onChange={() => {
                setRole(shareRole);
              }}
            />
            {es.sharing.roles[shareRole]}
          </label>
        ))}
      </fieldset>
      <Button type="submit" iconName="share" isFullWidth disabled={shareTrip.isPending}>
        {shareTrip.isPending ? es.sharing.sharing : es.sharing.submit}
      </Button>
      {sharedWith !== undefined && <p role="status">{es.sharing.shared(sharedWith)}</p>}
      {failure !== undefined && (
        <p role="alert" className={styles.error}>
          {describeFailure(failure)}
        </p>
      )}
    </form>
  );
}

function PeopleWithAccess({ storedTrip }: { readonly storedTrip: StoredTrip }) {
  const shares = useTripShares(storedTrip);
  if (shares.isPending) {
    return <LoadingState />;
  }
  if (shares.data?.ok !== true) {
    return null;
  }
  const people = shares.data.value;
  return (
    <Card title={es.sharing.peopleTitle}>
      {people.length <= 1 ? <p>{es.sharing.peopleEmpty}</p> : null}
      <ul className={styles.people}>
        {people.map((person) => (
          <li key={person.emailAddress} className={styles.person}>
            <span>
              <strong>{person.displayName ?? person.emailAddress}</strong>
              {person.displayName !== undefined && (
                <span className={styles.hint}> · {person.emailAddress}</span>
              )}
            </span>
            <span className={styles.hint}>{es.sharing.peopleRoles[person.role]}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Give someone access to the trip's Google Sheet by email, and see who already has it. */
export function ShareTripScreen() {
  const storedTrip = useCurrentTrip();
  const connection = useGoogleConnection();
  const { tripId, trip } = storedTrip;
  return (
    <div className={styles.screen}>
      <ScreenHeader
        title={es.sharing.title}
        subtitle={trip.overview.destination}
        backTo={routes.summary(tripId)}
      />
      {storedTrip.storage.kind !== 'googleSheet' ? (
        <EmptyState iconName="share" message={es.sharing.deviceOnly} />
      ) : !connection.isConnected ? (
        <EmptyState iconName="share" message={es.sharing.connectFirst}>
          <Button variant="secondary" onClick={() => void connection.connect()}>
            {es.google.connect}
          </Button>
        </EmptyState>
      ) : (
        <>
          <p className={styles.intro}>{es.sharing.intro}</p>
          <ShareForm tripId={tripId} />
          <PeopleWithAccess storedTrip={storedTrip} />
        </>
      )}
    </div>
  );
}
