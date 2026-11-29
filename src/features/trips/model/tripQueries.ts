import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MealSelectionChange, StopVisitChange, StoredTrip } from '../../../domain/trip';
import { useTripRepository } from './TripRepositoryContext';

export const tripQueryKeys = {
  all: ['trips'] as const,
  detail: (tripId: string) => ['trips', tripId] as const,
};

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

export function useSaveTrip() {
  const repository = useTripRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sourceText: string) => repository.saveTrip(sourceText),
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
    onSettled: (_data, _error, change) =>
      queryClient.invalidateQueries({ queryKey: tripQueryKeys.detail(change.tripId) }),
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
