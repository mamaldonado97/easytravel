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
}

/** The Google Drive operations the app needs. */
export interface DriveGateway {
  markAsTrip(fileId: string): Promise<Result<void, GoogleApiFailure>>;
  /** Trip Sheets this app can see: with `drive.file`, the ones it created or that were opened with it. */
  listTripFiles(): Promise<Result<TripFile[], GoogleApiFailure>>;
}

const fileListSchema = z.object({
  files: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        modifiedTime: z.string(),
        webViewLink: z.string().optional(),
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
        fields: 'files(id,name,modifiedTime,webViewLink)',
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
        })),
      );
    },
  };
}
