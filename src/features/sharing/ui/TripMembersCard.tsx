import type { TripMember } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import { Button, Card, LoadingState } from '../../../shared/ui';
import { useRemoveMember, useTripMembers } from '../model/sharingQueries';
import styles from './sharing.module.css';

interface TripMembersCardProps {
  readonly tripId: string;
  readonly ownerEmail: string;
  /** Only the owner can remove people. */
  readonly isOwner: boolean;
}

function describeMember(member: TripMember): string {
  return member.displayName ?? member.email;
}

/** Who has the trip: the owner and everyone it is shared with. */
export function TripMembersCard({ tripId, ownerEmail, isOwner }: TripMembersCardProps) {
  const members = useTripMembers(tripId);
  const removeMember = useRemoveMember(tripId);

  function confirmAndRemove(member: TripMember) {
    if (window.confirm(es.sharing.people.removeConfirmation(describeMember(member)))) {
      removeMember.mutate(member.email);
    }
  }

  const failure = [members.data, removeMember.data].find((result) => result?.ok === false);
  const people = members.data?.ok === true ? members.data.value : [];
  return (
    <Card title={es.sharing.people.title}>
      <ul className={styles.people} aria-label={es.sharing.people.title}>
        <li className={styles.person}>
          <span>{es.sharing.people.owner(ownerEmail)}</span>
        </li>
        {people.map((member) => (
          <li key={member.email} className={styles.person}>
            <span>
              <strong>{describeMember(member)}</strong>
              {member.displayName !== undefined && (
                <span className={styles.hint}> · {member.email}</span>
              )}
              <span className={styles.hint}> · {es.sharing.people.roles[member.role]}</span>
            </span>
            {isOwner && (
              <Button
                variant="ghost"
                disabled={removeMember.isPending}
                aria-label={es.sharing.people.removeLabel(describeMember(member))}
                onClick={() => {
                  confirmAndRemove(member);
                }}
              >
                {es.sharing.people.remove}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {members.isPending && <LoadingState />}
      {members.isSuccess && members.data.ok && people.length === 0 && (
        <p className={styles.hint}>{es.sharing.people.empty}</p>
      )}
      {failure?.ok === false && (
        <p role="alert" className={styles.error}>
          {es.sharing.failures[failure.error]}
        </p>
      )}
      {!isOwner && <p className={styles.hint}>{es.sharing.people.onlyOwnerShares}</p>}
    </Card>
  );
}
