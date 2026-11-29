// Public API of the trips feature. Other modules may only import from this file.
export { buildTripCardModel, type TripCardModel } from './model/tripCard';
export {
  GoogleConnectionProvider,
  useGoogleConnection,
  type GoogleConnection,
} from './model/GoogleConnectionContext';
export {
  tripQueryKeys,
  useTripDiscovery,
  useTripSync,
  type SaveTripRequest,
  useDeleteTrip,
  useSaveTrip,
  useSelectMealOption,
  useSetStopVisited,
  useStoredTrip,
  useTripList,
} from './model/tripQueries';
export {
  TripRepositoryProvider,
  useDeviceTripRepository,
  useIsSavingToAccount,
  useTripRepository,
} from './model/TripRepositoryContext';
export { useDeviceTripUpload, useTripLiveUpdates } from './model/accountTripQueries';
export { useCurrentTrip, type TripOutletContext } from './model/useCurrentTrip';
export { TripLayout } from './ui/TripLayout';
export { TripsScreen } from './ui/TripsScreen';
