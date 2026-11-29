import { z } from 'zod';
import { succeed, type Result } from '../../shared/lib';
import type { GoogleApiClient, GoogleApiFailure } from './googleApiClient';

export const DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3/files';

/** Marks on every Sheet the app creates, so it can find its trips again. */
export const TRIP_APP_PROPERTIES = { app: 'viajes', schemaVersion: '3' } as const;

export interface TripFile {
  readonly fileId: string;
  readonly name: string;
  readonly modifiedTime: string;
  readonly webViewLink: string | undefined;
  readonly isShared: boolean;
}

export type FilePermissionRole = 'reader' | 'writer';

export interface FilePermission {
  readonly emailAddress: string;
  readonly displayName: string | undefined;
  readonly role: 'owner' | FilePermissionRole | 'other';
}

/** The Google Drive operations the app needs. */
export interface DriveGateway {
  markAsTrip(fileId: string): Promise<Result<void, GoogleApiFailure>>;
  /** Trip Sheets this app can see: with `drive.file`, the ones it created or that were opened with it. */
  listTripFiles(): Promise<Result<TripFile[], GoogleApiFailure>>;
  /** Whether anyone besides the owner can open the file. */
  isFileShared(fileId: string): Promise<Result<boolean, GoogleApiFailure>>;
  /** Gives one person access by email; Google sends them a notification with the link. */
  shareFile(params: {
    readonly fileId: string;
    readonly emailAddress: string;
    readonly role: FilePermissionRole;
  }): Promise<Result<void, GoogleApiFailure>>;
  listPermissions(fileId: string): Promise<Result<FilePermission[], GoogleApiFailure>>;
}

const tripFileSchema = z.object({
  id: z.string(),
  name: z.string(),
  modifiedTime: z.string(),
  webViewLink: z.string().optional(),
  shared: z.boolean().optional(),
});

const fileListSchema = z.object({ files: z.array(tripFileSchema).default([]) });

const sharedFlagSchema = z.object({ shared: z.boolean().default(false) });

const permissionListSchema = z.object({
  permissions: z
    .array(
      z.object({
        type: z.string(),
        role: z.string(),
        emailAddress: z.string().optional(),
        displayName: z.string().optional(),
      }),
    )
    .default([]),
});

function buildTripQuery(): string {
  const conditions = Object.entries(TRIP_APP_PROPERTIES).map(
    ([key, value]) => `appProperties has { key='${key}' and value='${value}' }`,
  );
  return [...conditions, 'trashed = false'].join(' and ');
}

function toPermissionRole(role: string): FilePermission['role'] {
  return role === 'owner' || role === 'reader' || role === 'writer' ? role : 'other';
}

export function createDriveGateway(client: GoogleApiClient): DriveGateway {
  return {
    markAsTrip: async (fileId) => {
      const response = await client.send({
        method: 'PATCH',
        url: `${DRIVE_API_BASE_URL}/${fileId}`,
        body: { appProperties: TRIP_APP_PROPERTIES },
        responseSchema: z.unknown(),
      });
      return response.ok ? succeed(undefined) : response;
    },

    listTripFiles: async () => {
      const query = new URLSearchParams({
        q: buildTripQuery(),
        fields: 'files(id,name,modifiedTime,webViewLink,shared)',
        orderBy: 'modifiedTime desc',
      });
      const response = await client.send({
        method: 'GET',
        url: `${DRIVE_API_BASE_URL}?${query.toString()}`,
        responseSchema: fileListSchema,
      });
      if (!response.ok) {
        return response;
      }
      return succeed(
        response.value.files.map((file) => ({
          fileId: file.id,
          name: file.name,
          modifiedTime: file.modifiedTime,
          webViewLink: file.webViewLink,
          isShared: file.shared ?? false,
        })),
      );
    },

    isFileShared: async (fileId) => {
      const response = await client.send({
        method: 'GET',
        url: `${DRIVE_API_BASE_URL}/${fileId}?fields=shared`,
        responseSchema: sharedFlagSchema,
      });
      return response.ok ? succeed(response.value.shared) : response;
    },

    shareFile: async ({ fileId, emailAddress, role }) => {
      const query = new URLSearchParams({ sendNotificationEmail: 'true' });
      const response = await client.send({
        method: 'POST',
        url: `${DRIVE_API_BASE_URL}/${fileId}/permissions?${query.toString()}`,
        body: { type: 'user', role, emailAddress },
        responseSchema: z.unknown(),
      });
      return response.ok ? succeed(undefined) : response;
    },

    listPermissions: async (fileId) => {
      const query = new URLSearchParams({
        fields: 'permissions(type,role,emailAddress,displayName)',
      });
      const response = await client.send({
        method: 'GET',
        url: `${DRIVE_API_BASE_URL}/${fileId}/permissions?${query.toString()}`,
        responseSchema: permissionListSchema,
      });
      if (!response.ok) {
        return response;
      }
      return succeed(
        response.value.permissions
          .filter(
            (permission) => permission.type === 'user' && permission.emailAddress !== undefined,
          )
          .map((permission) => ({
            emailAddress: permission.emailAddress ?? '',
            displayName: permission.displayName,
            role: toPermissionRole(permission.role),
          })),
      );
    },
  };
}
