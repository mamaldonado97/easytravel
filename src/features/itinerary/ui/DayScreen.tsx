import { Navigate, useParams } from 'react-router';
import { getFocusDate, listStopsChangedByVisit } from '../../../domain/trip';
import { useCurrentTrip, useSetStopVisited } from '../../trips';
import { useNow } from '../../../shared/hooks';
import { es, formatLongDate } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { EmptyState, FactList, ScreenHeader, TabLinks } from '../../../shared/ui';
import { buildDayView, isTripDate } from '../model/dayView';
import { NextStopCard } from './NextStopCard';
import { StopTimeline } from './StopTimeline';
import styles from './itinerary.module.css';

/** One day of the trip: day tabs, key facts, the next stop and the timeline. */
export function DayScreen() {
  const { tripId, trip, visitedStopIds, mealSelections, bookings } = useCurrentTrip();
  const { date = '' } = useParams();
  const now = useNow();
  const setStopVisited = useSetStopVisited();
  if (!isTripDate(trip, date)) {
    return <Navigate to={routes.day(tripId, getFocusDate(trip, now))} replace />;
  }
  const dayView = buildDayView({
    trip,
    tripId,
    date,
    visitedStopIds,
    mealSelections,
    bookings,
  });
  return (
    <div className={styles.screen}>
      <ScreenHeader
        title={trip.overview.destination}
        subtitle={formatLongDate(date)}
        backTo={routes.home()}
      />
      <TabLinks label={es.day.tabsLabel} tabs={dayView.tabs} />
      <FactList layout="strip" facts={dayView.facts} />
      <NextStopCard trip={trip} tripId={tripId} now={now} />
      {dayView.stops.length === 0 ? (
        <EmptyState message={es.day.noStops} />
      ) : (
        <StopTimeline
          stops={dayView.stops}
          onToggleVisited={(stop) => {
            const isVisited = !stop.isVisited;
            setStopVisited.mutate({
              tripId,
              isVisited,
              stopIds: listStopsChangedByVisit({ trip, stopId: stop.stopId, isVisited }),
            });
          }}
        />
      )}
    </div>
  );
}
