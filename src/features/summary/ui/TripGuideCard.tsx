import { canReplaceTripContent, type StoredTrip } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { ButtonLink, Card } from '../../../shared/ui';
import styles from './summary.module.css';

/**
 * Whether the trip has its guide, with the way to add it (or write it again)
 * for whoever may change the trip. Others only see it once there is one.
 */
export function TripGuideCard({ storedTrip }: { readonly storedTrip: StoredTrip }) {
  const { tripId, trip, storage } = storedTrip;
  const guidedPlaceCount = new Set(trip.guideSections.map((section) => section.placeId)).size;
  const canAddGuide = canReplaceTripContent(storage);
  if (!canAddGuide && guidedPlaceCount === 0) {
    return null;
  }
  return (
    <Card title={es.guide.title}>
      <p className={styles.guideStatus}>
        {guidedPlaceCount === 0 ? es.guide.cardEmpty : es.guide.cardReady(guidedPlaceCount)}
      </p>
      {canAddGuide && (
        <ButtonLink
          to={routes.guide(tripId)}
          variant={guidedPlaceCount === 0 ? 'primary' : 'secondary'}
          iconName="summary"
          isFullWidth
        >
          {guidedPlaceCount === 0 ? es.guide.add : es.guide.regenerate}
        </ButtonLink>
      )}
    </Card>
  );
}
