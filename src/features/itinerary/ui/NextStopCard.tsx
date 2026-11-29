import { Link } from 'react-router';
import { formatTimeOfDay } from '../../../domain/schedule';
import { getNextStop, getStopId, type Trip } from '../../../domain/trip';
import { es, formatShortDate } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Card, Icon } from '../../../shared/ui';
import styles from './itinerary.module.css';

interface NextStopCardProps {
  readonly trip: Trip;
  readonly tripId: string;
  readonly now: Date;
}

/** "Siguiente": the next stop to start, by the clock of the destination. Hidden after the trip. */
export function NextStopCard({ trip, tripId, now }: NextStopCardProps) {
  const nextStop = getNextStop(trip, now);
  if (nextStop === undefined) {
    return null;
  }
  const link =
    nextStop.kind === 'activity'
      ? routes.place(tripId, nextStop.refId)
      : routes.meal(tripId, getStopId(nextStop));
  const content = (
    <>
      <span className={styles.nextLabel}>
        <span className={styles.accentDot} aria-hidden="true" />
        {es.day.nextTitle}
      </span>
      <strong className={styles.nextTitle}>{nextStop.title}</strong>
      <span className={styles.nextTime}>
        {es.day.nextAt(formatTimeOfDay(nextStop.startTime), formatShortDate(nextStop.date))}
      </span>
    </>
  );
  return (
    <Card tone="dark" as="div">
      {nextStop.kind === 'activity' || nextStop.kind === 'meal' ? (
        <Link to={link} className={styles.nextLink}>
          {content}
          <Icon name="chevronRight" />
        </Link>
      ) : (
        <div className={styles.nextLink}>{content}</div>
      )}
    </Card>
  );
}
