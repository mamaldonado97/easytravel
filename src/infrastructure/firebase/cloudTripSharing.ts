import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  isValidEmailAddress,
  normalizeEmailAddress,
  type JoinTripFailure,
  type ShareLink,
  type SharingFailure,
  type TripMember,
  type TripSharing,
} from '../../domain/trip';
import { fail, succeed, type Result } from '../../shared/lib';
import type { AccountUser } from './accountSession';
import {
  INVITES,
  inviteDocumentSchema,
  MEMBERS,
  memberDocumentSchema,
  TRIPS,
} from './firestoreCollections';

// firestore.rules asks for at least 20 characters; 16 random bytes make it unguessable.
const SHARE_LINK_CODE_BYTES = 16;

export interface CloudTripSharingDependencies {
  readonly firestore: Firestore;
  readonly user: AccountUser;
  readonly isOnline?: () => boolean;
  readonly now?: () => Date;
  readonly createLinkCode?: () => string;
}

function createRandomLinkCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(SHARE_LINK_CODE_BYTES));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function readErrorCode(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
}

function toSharingFailure(error: unknown): SharingFailure {
  const code = readErrorCode(error);
  if (code === 'permission-denied') {
    return 'forbidden';
  }
  return code === 'unavailable' ? 'offline' : 'unknown';
}

/**
 * Sharing goes straight to the server and waits for it, unlike other changes:
 * someone is told "shared" only once the rules have accepted it.
 */
export function createCloudTripSharing(dependencies: CloudTripSharingDependencies): TripSharing {
  const { firestore, user } = dependencies;
  const isOnline = dependencies.isOnline ?? (() => globalThis.navigator.onLine);
  const timestamp = () => (dependencies.now?.() ?? new Date()).toISOString();
  const createLinkCode = dependencies.createLinkCode ?? createRandomLinkCode;

  const memberReference = (tripId: string, email: string) =>
    doc(firestore, TRIPS, tripId, MEMBERS, email);
  const inviteReference = (code: string) => doc(firestore, INVITES, code);

  async function attempt<Value>(
    action: () => Promise<Value>,
  ): Promise<Result<Value, SharingFailure>> {
    if (!isOnline()) {
      return fail('offline');
    }
    try {
      return succeed(await action());
    } catch (error) {
      return fail(toSharingFailure(error));
    }
  }

  async function canAlreadyOpen(tripId: string): Promise<boolean> {
    try {
      return (await getDoc(doc(firestore, TRIPS, tripId))).exists();
    } catch {
      // Not the owner nor a member yet: the rules refuse to show it.
      return false;
    }
  }

  async function join(code: string): Promise<Result<string, JoinTripFailure>> {
    const invite = inviteDocumentSchema.safeParse((await getDoc(inviteReference(code))).data());
    if (!invite.success) {
      return fail('linkNotFound');
    }
    const { tripId, role } = invite.data;
    if (!(await canAlreadyOpen(tripId))) {
      await setDoc(memberReference(tripId, user.email), {
        email: user.email,
        role,
        tripId,
        inviteCode: code,
        addedBy: user.email,
        createdAt: timestamp(),
        ...(user.displayName === undefined ? {} : { displayName: user.displayName }),
      });
    }
    return succeed(tripId);
  }

  return {
    addMember: async ({ tripId, email, role }) => {
      const normalizedEmail = normalizeEmailAddress(email);
      if (!isValidEmailAddress(normalizedEmail)) {
        return fail('invalidEmail');
      }
      if (normalizedEmail === user.email) {
        return fail('ownEmail');
      }
      return attempt(() =>
        setDoc(
          memberReference(tripId, normalizedEmail),
          { email: normalizedEmail, role, tripId, addedBy: user.email, createdAt: timestamp() },
          { merge: true },
        ),
      );
    },

    listMembers: (tripId) =>
      attempt(async () => {
        const members = await getDocs(collection(firestore, TRIPS, tripId, MEMBERS));
        return members.docs
          .map((member) => memberDocumentSchema.safeParse(member.data()))
          .filter((member) => member.success)
          .map(({ data }): TripMember => ({
            email: data.email,
            displayName: data.displayName,
            role: data.role,
          }))
          .sort((first, second) => first.email.localeCompare(second.email));
      }),

    updateMember: async ({ tripId, email, newEmail, role }) => {
      const normalizedEmail = normalizeEmailAddress(newEmail);
      if (!isValidEmailAddress(normalizedEmail)) {
        return fail('invalidEmail');
      }
      if (normalizedEmail === user.email) {
        return fail('ownEmail');
      }
      if (normalizedEmail === email) {
        return attempt(() => updateDoc(memberReference(tripId, email), { role }));
      }
      // One batch, so the trip is never left shared with both emails or with neither.
      return attempt(() => {
        const batch = writeBatch(firestore);
        batch.delete(memberReference(tripId, email));
        batch.set(memberReference(tripId, normalizedEmail), {
          email: normalizedEmail,
          role,
          tripId,
          addedBy: user.email,
          createdAt: timestamp(),
        });
        return batch.commit();
      });
    },

    removeMember: ({ tripId, email }) => attempt(() => deleteDoc(memberReference(tripId, email))),

    createShareLink: ({ tripId, role }) =>
      attempt(async () => {
        const link: ShareLink = { code: createLinkCode(), tripId, role, createdAt: timestamp() };
        await setDoc(inviteReference(link.code), {
          tripId,
          role,
          createdBy: user.uid,
          createdAt: link.createdAt,
        });
        return link;
      }),

    listShareLinks: (tripId) =>
      attempt(async () => {
        const invites = await getDocs(
          query(
            collection(firestore, INVITES),
            where('createdBy', '==', user.uid),
            where('tripId', '==', tripId),
          ),
        );
        return invites.docs
          .flatMap((invite): ShareLink[] => {
            const parsed = inviteDocumentSchema.safeParse(invite.data());
            return parsed.success
              ? [
                  {
                    code: invite.id,
                    tripId,
                    role: parsed.data.role,
                    createdAt: parsed.data.createdAt,
                  },
                ]
              : [];
          })
          .sort((first, second) => first.createdAt.localeCompare(second.createdAt));
      }),

    revokeShareLink: (link) => attempt(() => deleteDoc(inviteReference(link.code))),

    joinTrip: async (code) => {
      if (!isOnline()) {
        return fail('offline');
      }
      try {
        return await join(code);
      } catch (error) {
        return fail(readErrorCode(error) === 'unavailable' ? 'offline' : 'unknown');
      }
    },
  };
}
