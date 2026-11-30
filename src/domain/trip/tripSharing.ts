import type { Result } from '../../shared/lib';
import type { ShareRole } from './tripRepository';

/** Someone the trip is shared with (the owner is not listed). */
export interface TripMember {
  readonly email: string;
  /** Known once they have opened the trip through a link. */
  readonly displayName: string | undefined;
  readonly role: ShareRole;
}

/** A link that lets anyone signed in who has it join the trip with `role`. */
export interface ShareLink {
  readonly code: string;
  readonly tripId: string;
  readonly role: ShareRole;
  readonly createdAt: string;
}

export type SharingFailure =
  /** Sharing needs the server: it is not queued like other changes. */
  | 'offline'
  | 'invalidEmail'
  /** The owner already has the trip. */
  | 'ownEmail'
  /** Only the owner shares, and only trips in the account. */
  | 'forbidden'
  | 'unknown';

export type JoinTripFailure = 'offline' | 'linkNotFound' | 'unknown';

/**
 * Sharing trips kept in the account. People are identified by their Google
 * email: shared by email, the trip appears in their list once they sign in
 * with it; through a link, anyone signed in who opens it joins.
 */
export interface TripSharing {
  addMember(request: {
    readonly tripId: string;
    readonly email: string;
    readonly role: ShareRole;
  }): Promise<Result<void, SharingFailure>>;
  listMembers(tripId: string): Promise<Result<TripMember[], SharingFailure>>;
  /**
   * Changes someone's role and/or email. A new email is a different person:
   * the old one loses the trip and the new one gets it.
   */
  updateMember(request: {
    readonly tripId: string;
    readonly email: string;
    readonly newEmail: string;
    readonly role: ShareRole;
  }): Promise<Result<void, SharingFailure>>;
  removeMember(request: {
    readonly tripId: string;
    readonly email: string;
  }): Promise<Result<void, SharingFailure>>;
  createShareLink(request: {
    readonly tripId: string;
    readonly role: ShareRole;
  }): Promise<Result<ShareLink, SharingFailure>>;
  /** The owner's active links for the trip. */
  listShareLinks(tripId: string): Promise<Result<ShareLink[], SharingFailure>>;
  /** Stops the link from working; people who already joined keep the trip. */
  revokeShareLink(link: ShareLink): Promise<Result<void, SharingFailure>>;
  /** Joins the trip of a share link (or just finds it, if already in it) and returns its id. */
  joinTrip(code: string): Promise<Result<string, JoinTripFailure>>;
}
