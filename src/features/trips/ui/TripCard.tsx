import { Link } from 'react-router';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Badge, Button, Icon } from '../../../shared/ui';
import { describeTripDeletion, getTripLocationBadge, type TripCardModel } from '../model/tripCard';
import styles from './trips.module.css';

interface TripCardProps {
  readonly card: TripCardModel;
  readonly onDelete: (card: TripCardModel) => void;
}

export function TripCard({ card, onDelete }: TripCardProps) {
  const locationBadge = getTripLocationBadge(card);
  return (
    <article className={styles.tripCard}>
      <Link to={routes.trip(card.tripId)} className={styles.tripCardLink}>
        <span className={styles.tripCountdown}>{card.countdown}</span>
        <h2 className={styles.tripDestination}>{card.destination}</h2>
        <p className={styles.tripMeta}>
          {card.country} · {card.dateRange}
        </p>
        <p className={styles.tripMeta}>{es.home.stopCount(card.stopCount)}</p>
        <span className={styles.tripBadges}>
          {card.pendingReservationCount > 0 && (
            <Badge tone="paid">{es.home.pendingReservations(card.pendingReservationCount)}</Badge>
          )}
          <Badge tone={locationBadge.tone}>{locationBadge.label}</Badge>
          {card.isShared && <Badge tone="meal">{es.home.shared}</Badge>}
        </span>
        <span className={styles.tripChevron}>
          <Icon name="chevronRight" />
        </span>
      </Link>
      <Button
        variant="danger"
        isIconOnly
        iconName="trash"
        aria-label={describeTripDeletion(card).label}
        onClick={() => {
          onDelete(card);
        }}
      />
    </article>
  );
}
