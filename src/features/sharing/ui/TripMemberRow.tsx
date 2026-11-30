import { useId, useState, type SubmitEvent } from 'react';
import type { ShareRole, SharingFailure, TripMember } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import type { Result } from '../../../shared/lib';
import { Button } from '../../../shared/ui';
import styles from './sharing.module.css';

const SHARE_ROLES: readonly ShareRole[] = ['reader', 'writer'];

export interface MemberUpdate {
  readonly email: string;
  readonly newEmail: string;
  readonly role: ShareRole;
}

interface TripMemberRowProps {
  readonly member: TripMember;
  /** Only the owner changes or removes people; others just see them. */
  readonly canEdit: boolean;
  readonly isBusy: boolean;
  readonly onUpdate: (update: MemberUpdate) => Promise<Result<void, SharingFailure>>;
  readonly onRemove: (member: TripMember) => void;
}

function describeMember(member: TripMember): string {
  return member.displayName ?? member.email;
}

/** One person with access: their email and permission can be changed, or they can be removed. */
export function TripMemberRow({ member, canEdit, isBusy, onUpdate, onRemove }: TripMemberRowProps) {
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [draftEmail, setDraftEmail] = useState(member.email);
  const emailId = useId();
  const roleId = useId();
  const name = describeMember(member);

  async function saveEmail(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await onUpdate({ email: member.email, newEmail: draftEmail, role: member.role });
    if (result.ok) {
      setIsEditingEmail(false);
    }
  }

  if (isEditingEmail) {
    return (
      <li className={styles.member}>
        <form className={styles.memberEditor} onSubmit={(event) => void saveEmail(event)}>
          <label htmlFor={emailId} className={styles.label}>
            {es.sharing.people.newEmailLabel(name)}
          </label>
          <input
            id={emailId}
            className={styles.input}
            type="email"
            inputMode="email"
            required
            value={draftEmail}
            onChange={(event) => {
              setDraftEmail(event.target.value);
            }}
          />
          <div className={styles.memberActions}>
            <Button type="submit" disabled={isBusy}>
              {es.sharing.people.save}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setDraftEmail(member.email);
                setIsEditingEmail(false);
              }}
            >
              {es.sharing.people.cancel}
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={styles.member}>
      <span className={styles.memberName}>
        <strong>{name}</strong>
        {member.displayName !== undefined && <span className={styles.hint}>{member.email}</span>}
      </span>
      {canEdit ? (
        <div className={styles.memberActions}>
          <label htmlFor={roleId} className={styles.visuallyHidden}>
            {es.sharing.people.roleLabel(name)}
          </label>
          <select
            id={roleId}
            className={styles.select}
            value={member.role}
            disabled={isBusy}
            onChange={(event) => {
              const role = SHARE_ROLES.find((candidate) => candidate === event.target.value);
              if (role !== undefined) {
                void onUpdate({ email: member.email, newEmail: member.email, role });
              }
            }}
          >
            {SHARE_ROLES.map((role) => (
              <option key={role} value={role}>
                {es.sharing.roles[role]}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            disabled={isBusy}
            aria-label={es.sharing.people.editEmailLabel(name)}
            onClick={() => {
              setIsEditingEmail(true);
            }}
          >
            {es.sharing.people.editEmail}
          </Button>
          <Button
            variant="ghost"
            disabled={isBusy}
            aria-label={es.sharing.people.removeLabel(name)}
            onClick={() => {
              onRemove(member);
            }}
          >
            {es.sharing.people.remove}
          </Button>
        </div>
      ) : (
        <span className={styles.hint}>{es.sharing.people.roles[member.role]}</span>
      )}
    </li>
  );
}
