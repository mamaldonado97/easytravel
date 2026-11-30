import { useId, useState, type SubmitEvent } from 'react';
import { normalizeEmailAddress, type ShareRole } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import { Button, Card } from '../../../shared/ui';
import { useAddMember } from '../model/sharingQueries';
import { ShareRolePicker } from './ShareRolePicker';
import styles from './sharing.module.css';

/** The owner adds someone by their Google email. */
export function ShareByEmailForm({ tripId }: { readonly tripId: string }) {
  const addMember = useAddMember(tripId);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ShareRole>('writer');
  const [sharedWith, setSharedWith] = useState<string | undefined>();
  const emailId = useId();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSharedWith(undefined);
    addMember.mutate(
      { email, role },
      {
        onSuccess: (result) => {
          if (result.ok) {
            setSharedWith(normalizeEmailAddress(email));
            setEmail('');
          }
        },
      },
    );
  }

  const failure = addMember.data?.ok === false ? addMember.data.error : undefined;
  return (
    <Card title={es.sharing.byEmail.title}>
      <form className={styles.form} onSubmit={submit}>
        <p className={styles.hint}>{es.sharing.byEmail.intro}</p>
        <label htmlFor={emailId} className={styles.label}>
          {es.sharing.byEmail.emailLabel}
        </label>
        <input
          id={emailId}
          className={styles.input}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder={es.sharing.byEmail.emailPlaceholder}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
          }}
        />
        <ShareRolePicker name="email-share-role" role={role} onChange={setRole} />
        <Button type="submit" iconName="share" isFullWidth disabled={addMember.isPending}>
          {addMember.isPending ? es.sharing.byEmail.sharing : es.sharing.byEmail.submit}
        </Button>
        {sharedWith !== undefined && <p role="status">{es.sharing.byEmail.shared(sharedWith)}</p>}
        {failure !== undefined && (
          <p role="alert" className={styles.error}>
            {es.sharing.failures[failure]}
          </p>
        )}
      </form>
    </Card>
  );
}
