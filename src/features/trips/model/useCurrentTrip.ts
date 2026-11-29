import { useOutletContext } from 'react-router';
import type { StoredTrip } from '../../../domain/trip';

/** What {@link TripLayout} hands to the screens nested inside it. */
export interface TripOutletContext {
  readonly storedTrip: StoredTrip;
}

/** The trip of the current `/viaje/:tripId/…` route, already loaded by the layout. */
export function useCurrentTrip(): StoredTrip {
  return useOutletContext<TripOutletContext>().storedTrip;
}
