import { useState } from 'react';
import type { ShareRole } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import { Button, Card, LoadingState } from '../../../shared/ui';
import { useCreateShareLink, useRevokeShareLink, useShareLinks } from '../model/sharingQueries';
import { ShareLinkItem } from './ShareLinkItem';
import { ShareRolePicker } from './ShareRolePicker';
import styles from './sharing.module.css';

interface ShareLinksCardProps {
  readonly tripId: string;
  readonly destination: string;
}

/** The owner creates links to send (for example by WhatsApp) and switches them off. */
export function ShareLinksCard({ tripId, destination }: ShareLinksCardProps) {
  const links = useShareLinks(tripId);
  const createLink = useCreateShareLink(tripId);
  const revokeLink = useRevokeShareLink(tripId);
  const [role, setRole] = useState<ShareRole>('writer');
  const failure = [createLink.data, revokeLink.data, links.data].find(
    (result) => result?.ok === false,
  );
  const activeLinks = links.data?.ok === true ? links.data.value : [];
  return (
    <Card title={es.sharing.byLink.title}>
      <div className={styles.form}>
        <p className={styles.hint}>{es.sharing.byLink.intro}</p>
        <ShareRolePicker name="link-share-role" role={role} onChange={setRole} />
        <Button
          iconName="plus"
          variant="secondary"
          isFullWidth
          disabled={createLink.isPending}
          onClick={() => {
            createLink.mutate(role);
          }}
        >
          {createLink.isPending ? es.sharing.byLink.creating : es.sharing.byLink.create}
        </Button>
        {failure?.ok === false && (
          <p role="alert" className={styles.error}>
            {es.sharing.failures[failure.error]}
          </p>
        )}
        {links.isPending && <LoadingState />}
        {links.isSuccess && activeLinks.length === 0 && (
          <p className={styles.hint}>{es.sharing.byLink.empty}</p>
        )}
        {activeLinks.length > 0 && (
          <ul className={styles.links}>
            {activeLinks.map((link) => (
              <ShareLinkItem
                key={link.code}
                link={link}
                destination={destination}
                isRevoking={revokeLink.isPending}
                onRevoke={(revoked) => {
                  revokeLink.mutate(revoked);
                }}
              />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
