import { Link } from 'react-router';
import { es } from '../../../shared/i18n';
import type { ReservationItemView } from '../model/reservationsView';
import styles from './reservations.module.css';

/** What it is, when and how much: shared by pending and booked reservations. */
export function ReservationDetails({ item }: { readonly item: ReservationItemView }) {
  return (
    <div className={styles.details}>
      <h3 className={styles.title}>
        {item.placeLink === undefined ? item.title : <Link to={item.placeLink}>{item.title}</Link>}
      </h3>
      {(item.when !== undefined || item.price !== undefined) && (
        <dl className={styles.facts}>
          {item.when !== undefined && (
            <div>
              <dt>{es.reservations.when}</dt>
              <dd>{item.when}</dd>
            </div>
          )}
          {item.price !== undefined && (
            <div>
              <dt>{es.reservations.price}</dt>
              <dd>{item.price}</dd>
            </div>
          )}
        </dl>
      )}
      {item.advice !== undefined && <p className={styles.advice}>{item.advice}</p>}
    </div>
  );
}
