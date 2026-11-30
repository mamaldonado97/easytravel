import { useCurrentTrip } from '../../trips';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { EmptyState, ScreenHeader } from '../../../shared/ui';
import { ShareByEmailForm } from './ShareByEmailForm';
import { ShareLinksCard } from './ShareLinksCard';
import { TripMembersCard } from './TripMembersCard';
import styles from './sharing.module.css';

/** The owner shares by email or link and manages who has access; others see who is on it. */
export function ShareTripScreen() {
  const { tripId, trip, storage } = useCurrentTrip();
  const { destination } = trip.overview;
  return (
    <div className={styles.screen}>
      <ScreenHeader
        title={es.sharing.title}
        subtitle={destination}
        backTo={routes.summary(tripId)}
      />
      {storage.kind === 'device' ? (
        <EmptyState iconName="share" message={es.sharing.deviceOnly} />
      ) : (
        <>
          {storage.role === 'owner' && (
            <>
              <ShareByEmailForm tripId={tripId} />
              <ShareLinksCard tripId={tripId} destination={destination} />
            </>
          )}
          <TripMembersCard
            tripId={tripId}
            ownerEmail={storage.ownerEmail}
            isOwner={storage.role === 'owner'}
          />
        </>
      )}
    </div>
  );
}
