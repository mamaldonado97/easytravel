import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  MealSelectionChange,
  StopVisitChange,
  StoredTrip,
  TripDestination,
} from '../../../domain/trip';
import { useGoogleConnection } from './GoogleConnectionContext';
import { useTripRepository } from './TripRepositoryContext';

export const tripQueryKeys = {
  all: ['trips'] as const,
  detail: (tripId: string) => ['trips', tripId] as const,
  // Kept outside ['trips'] so that refreshing the cache never triggers a call to Google by itself.
  sync: (tripId: string) => ['tripSync', tripId] as const,
  discovery: ['tripDiscovery'] as const,
};

// Google is asked again when the app comes back to the foreground or online, at most this often.
const SYNC_STALE_MILLISECONDS = 60_000;

export function useTripList() {
  const repository = useTripRepository();
  return useQuery({ queryKey: tripQueryKeys.all, queryFn: () => repository.listTrips() });
}

/** One trip; resolves to `null` when it does not exist, so "not found" is not an error. */
export function useStoredTrip(tripId: string) {
  const repository = useTripRepository();
  return useQuery({
    queryKey: tripQueryKeys.detail(tripId),
    queryFn: async () => (await repository.getTrip(tripId)) ?? null,
  });
}

export interface SaveTripRequest {
  readonly sourceText: string;
  readonly destination: TripDestination;
}

export function useSaveTrip() {
  const repository = useTripRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceText, destination }: SaveTripRequest) =>
      repository.saveTrip(sourceText, destination),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripQueryKeys.all }),
  });
}

export function useDeleteTrip() {
  const repository = useTripRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tripId: string) => repository.deleteTrip(tripId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripQueryKeys.all }),
  });
}

/**
 * Applies a change to the cached trip straight away and saves it in the
 * background, rolling back if saving fails.
 */
function useOptimisticTripChange<Change extends { readonly tripId: string }>(params: {
  readonly save: (change: Change) => Promise<void>;
  readonly apply: (storedTrip: StoredTrip, change: Change) => StoredTrip;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: params.save,
    onMutate: async (change: Change) => {
      const queryKey = tripQueryKeys.detail(change.tripId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<StoredTrip | null>(queryKey);
      if (previous) {
        queryClient.setQueryData<StoredTrip>(queryKey, params.apply(previous, change));
      }
      return { previous };
    },
    onError: (_error, change, context) => {
      queryClient.setQueryData(tripQueryKeys.detail(change.tripId), context?.previous);
    },
    onSettled: async (_data, _error, change) => {
      await queryClient.invalidateQueries({ queryKey: tripQueryKeys.detail(change.tripId) });
      // A Sheet trip sends its pending changes on the next sync.
      await queryClient.invalidateQueries({ queryKey: tripQueryKeys.sync(change.tripId) });
    },
  });
}

/** Saves the chosen meal option of a meal stop. */
export function useSelectMealOption() {
  const repository = useTripRepository();
  return useOptimisticTripChange<MealSelectionChange>({
    save: (change) => repository.selectMealOption(change),
    apply: (storedTrip, change) => ({
      ...storedTrip,
      mealSelections: { ...storedTrip.mealSelections, [change.stopId]: change.restaurantId },
    }),
  });
}

/** Ticks a stop off as visited, or back. */
export function useSetStopVisited() {
  const repository = useTripRepository();
  return useOptimisticTripChange<StopVisitChange>({
    save: (change) => repository.setStopVisited(change),
    apply: (storedTrip, change) => {
      const otherStopIds = storedTrip.visitedStopIds.filter((stopId) => stopId !== change.stopId);
      return {
        ...storedTrip,
        visitedStopIds: change.isVisited ? [...otherStopIds, change.stopId] : otherStopIds,
      };
    },
  });
}

/**
 * Keeps a Sheet trip in step with its Google Sheet in the background: on
 * opening, when the app regains focus or the network, and after a change.
 * The screen keeps showing the cached copy meanwhile.
 */
export function useTripSync(storedTrip: StoredTrip) {
  const repository = useTripRepository();
  const queryClient = useQueryClient();
  const { isConnected } = useGoogleConnection();
  const { tripId } = storedTrip;
  return useQuery({
    queryKey: tripQueryKeys.sync(tripId),
    queryFn: async () => {
      const result = await repository.syncTrip(tripId);
      if (result.ok) {
        queryClient.setQueryData(tripQueryKeys.detail(tripId), result.value);
      }
      return result;
    },
    enabled: storedTrip.storage.kind === 'googleSheet' && isConnected,
    networkMode: 'online',
    staleTime: SYNC_STALE_MILLISECONDS,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: false,
  });
}

/** Looks in Drive for trip Sheets this device does not know yet, once connected. */
export function useTripDiscovery() {
  const repository = useTripRepository();
  const queryClient = useQueryClient();
  const { isConnected } = useGoogleConnection();
  return useQuery({
    queryKey: tripQueryKeys.discovery,
    queryFn: async () => {
      const result = await repository.discoverTrips();
      if (result.ok) {
        queryClient.setQueryData(tripQueryKeys.all, result.value);
      }
      return result;
    },
    enabled: isConnected,
    networkMode: 'online',
    staleTime: SYNC_STALE_MILLISECONDS,
    retry: false,
  });
}
