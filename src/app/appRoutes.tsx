import type { RouteObject } from 'react-router';
import { ImportScreen, SheetReportScreen } from '../features/import';
import { DayScreen, PlaceScreen } from '../features/itinerary';
import { DayMapScreen } from '../features/map';
import { MealScreen } from '../features/meals';
import { OpenSharedTripButton, ShareTripScreen } from '../features/sharing';
import { SummaryScreen } from '../features/summary';
import { TripLayout, TripsScreen } from '../features/trips';
import { es } from '../shared/i18n';
import { ROUTE_PATTERNS, routes } from '../shared/lib';
import { ButtonLink, ErrorState } from '../shared/ui';

function NotFoundScreen() {
  return (
    <ErrorState title={es.common.notFoundTitle} message={es.common.tripNotFound}>
      <ButtonLink to={routes.home()} variant="secondary">
        {es.common.goHome}
      </ButtonLink>
    </ErrorState>
  );
}

export const appRoutes: RouteObject[] = [
  {
    path: ROUTE_PATTERNS.home,
    element: <TripsScreen openSharedTripAction={<OpenSharedTripButton />} />,
  },
  { path: ROUTE_PATTERNS.importTrip, element: <ImportScreen /> },
  {
    path: ROUTE_PATTERNS.trip,
    element: <TripLayout />,
    children: [
      // The layout redirects the bare trip URL to the day that makes sense right now.
      { index: true, element: null },
      { path: ROUTE_PATTERNS.day, element: <DayScreen /> },
      { path: ROUTE_PATTERNS.place, element: <PlaceScreen /> },
      { path: ROUTE_PATTERNS.meal, element: <MealScreen /> },
      { path: ROUTE_PATTERNS.map, element: <DayMapScreen /> },
      { path: ROUTE_PATTERNS.summary, element: <SummaryScreen /> },
      { path: ROUTE_PATTERNS.sheetReport, element: <SheetReportScreen /> },
      { path: ROUTE_PATTERNS.share, element: <ShareTripScreen /> },
    ],
  },
  { path: '*', element: <NotFoundScreen /> },
];
