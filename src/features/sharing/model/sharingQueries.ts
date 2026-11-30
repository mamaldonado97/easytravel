import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  JoinTripFailure,
  ShareLink,
  ShareRole,
  SharingFailure,
  TripSharing,
} from '../../../domain/trip';
import { fail, type Result } from '../../../shared/lib';
import { tripQueryKeys } from '../../trips';
import { useTripSharing } from './TripSharingContext';

export const sharingQueryKeys = {
  members: (tripId: string) => ['tripMembers', tripId] as const,
  links: (tripId: string) => ['shareLinks', tripId] as const,
};

const WITHOUT_ACCOUNT: Result<never, SharingFailure> = fail('forbidden');

function withSharing<Value>(
  sharing: TripSharing | undefined,
  action: (sharing: TripSharing) => Promise<Result<Value, SharingFailure>>,
): Promise<Result<Value, SharingFailure>> {
  return sharing === undefined ? Promise.resolve(WITHOUT_ACCOUNT) : action(sharing);
}

/** The people the trip is shared with, asked to the server each time the screen opens. */
export function useTripMembers(tripId: string) {
  const sharing = useTripSharing();
  return useQuery({
    queryKey: sharingQueryKeys.members(tripId),
    queryFn: () => withSharing(sharing, (service) => service.listMembers(tripId)),
    enabled: sharing !== undefined,
    staleTime: 0,
  });
}

/** The owner's active share links for the trip. */
export function useShareLinks(tripId: string) {
  const sharing = useTripSharing();
  return useQuery({
    queryKey: sharingQueryKeys.links(tripId),
    queryFn: () => withSharing(sharing, (service) => service.listShareLinks(tripId)),
    enabled: sharing !== undefined,
    staleTime: 0,
  });
}

/** A sharing change that, once accepted, refreshes the lists it affects. */
function useSharingChange<Request, Value>(params: {
  readonly tripId: string;
  readonly run: (sharing: TripSharing, request: Request) => Promise<Result<Value, SharingFailure>>;
  readonly refreshes: 'members' | 'links';
}) {
  const sharing = useTripSharing();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: Request) =>
      withSharing(sharing, (service) => params.run(service, request)),
    onSuccess: (result) =>
      result.ok
        ? queryClient.invalidateQueries({
            queryKey: sharingQueryKeys[params.refreshes](params.tripId),
          })
        : undefined,
  });
}

export function useAddMember(tripId: string) {
  return useSharingChange({
    tripId,
    refreshes: 'members',
    run: (sharing, request: { readonly email: string; readonly role: ShareRole }) =>
      sharing.addMember({ tripId, ...request }),
  });
}

export function useUpdateMember(tripId: string) {
  return useSharingChange({
    tripId,
    refreshes: 'members',
    run: (
      sharing,
      request: { readonly email: string; readonly newEmail: string; readonly role: ShareRole },
    ) => sharing.updateMember({ tripId, ...request }),
  });
}

export function useRemoveMember(tripId: string) {
  return useSharingChange({
    tripId,
    refreshes: 'members',
    run: (sharing, email: string) => sharing.removeMember({ tripId, email }),
  });
}

export function useCreateShareLink(tripId: string) {
  return useSharingChange({
    tripId,
    refreshes: 'links',
    run: (sharing, role: ShareRole) => sharing.createShareLink({ tripId, role }),
  });
}

export function useRevokeShareLink(tripId: string) {
  return useSharingChange({
    tripId,
    refreshes: 'links',
    run: (sharing, link: ShareLink) => sharing.revokeShareLink(link),
  });
}

/**
 * Joins the trip of a share link once the person is signed in. A query rather
 * than a mutation: joining twice is harmless and it runs by itself on opening.
 */
export function useJoinTrip(code: string) {
  const sharing = useTripSharing();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['joinTrip', code],
    queryFn: async (): Promise<Result<string, JoinTripFailure>> => {
      const joined: Result<string, JoinTripFailure> =
        sharing === undefined ? fail('unknown') : await sharing.joinTrip(code);
      if (joined.ok) {
        await queryClient.invalidateQueries({ queryKey: tripQueryKeys.all });
      }
      return joined;
    },
    enabled: sharing !== undefined,
    retry: false,
  });
}
