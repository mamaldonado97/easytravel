import { Link } from 'react-router';
import { formatTimeOfDay } from '../../../domain/schedule';
import { getNextStop, getStopId, type Trip } from '../../../domain/trip';
import { es, formatShortDate } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import styles from './itinerary.module.css';

// Wayzi, the mascot, served from public/ under the app's base path.
const MASCOT_URL = `${import.meta.env.BASE_URL}wayzi.svg`;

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
      <span className={styles.nextText}>
        <span className={styles.nextLabel}>
          <span className={styles.accentDot} aria-hidden="true" />
          {es.day.nextTitle}
        </span>
        <strong className={styles.nextTitle}>{nextStop.title}</strong>
        <span className={styles.nextTime}>
          {es.day.nextAt(formatTimeOfDay(nextStop.startTime), formatShortDate(nextStop.date))}
        </span>
      </span>
      {/* Decorative: the card already says everything in text. */}
      <img className={styles.mascot} src={MASCOT_URL} alt="" width={84} height={84} />
    </>
  );
  return (
    <div className={styles.nextCard}>
      {nextStop.kind === 'activity' || nextStop.kind === 'meal' ? (
        <Link to={link} className={styles.nextLink}>
          {content}
        </Link>
      ) : (
        <div className={styles.nextLink}>{content}</div>
      )}
    </div>
  );
}
