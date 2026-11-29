import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { OpenSharedTripFailure, ShareTripRequest, StoredTrip } from '../../../domain/trip';
import { tripQueryKeys, useGoogleConnection, useTripRepository } from '../../trips';
import { es } from '../../../shared/i18n';
import { fail, type Result } from '../../../shared/lib';
import { useSpreadsheetPicker } from './SpreadsheetPickerContext';

export const sharingQueryKeys = {
  shares: (tripId: string) => ['tripShares', tripId] as const,
};

/** Who can open the trip's Sheet, read from Drive while connected. */
export function useTripShares(storedTrip: StoredTrip) {
  const repository = useTripRepository();
  const { isConnected } = useGoogleConnection();
  return useQuery({
    queryKey: sharingQueryKeys.shares(storedTrip.tripId),
    queryFn: () => repository.listTripShares(storedTrip.tripId),
    enabled: isConnected && storedTrip.storage.kind === 'googleSheet',
    networkMode: 'online',
    retry: false,
  });
}

export function useShareTrip() {
  const repository = useTripRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: ShareTripRequest) => repository.shareTrip(request),
    onSuccess: async (_result, request) => {
      await queryClient.invalidateQueries({ queryKey: sharingQueryKeys.shares(request.tripId) });
      await queryClient.invalidateQueries({ queryKey: tripQueryKeys.detail(request.tripId) });
      await queryClient.invalidateQueries({ queryKey: tripQueryKeys.all });
    },
  });
}

export type OpenSharedTripError = OpenSharedTripFailure | 'cancelled' | 'pickerUnavailable';

/**
 * Connects to Google if needed, lets the user choose the Sheet in Google
 * Picker (which grants the app access to that one file) and caches the trip.
 */
export function useOpenSharedTrip() {
  const repository = useTripRepository();
  const picker = useSpreadsheetPicker();
  const connection = useGoogleConnection();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (): Promise<Result<StoredTrip, OpenSharedTripError>> => {
      if (picker === undefined) {
        return fail('pickerUnavailable');
      }
      if (!connection.isConnected) {
        const connected = await connection.connect();
        if (!connected.ok) {
          return fail('notConnected');
        }
      }
      const picked = await picker.pickSpreadsheet({
        title: es.sharing.openShared.pickerTitle,
        sharedWithMeLabel: es.sharing.openShared.sharedWithMeTab,
      });
      if (!picked.ok) {
        return fail(picked.error === 'unavailable' ? 'pickerUnavailable' : picked.error);
      }
      return repository.openSharedTrip(picked.value);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripQueryKeys.all }),
  });
  return { ...mutation, isAvailable: picker !== undefined };
}
