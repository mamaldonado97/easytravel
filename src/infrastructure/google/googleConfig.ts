import { z } from 'zod';

/** Values from `.env.local` (see docs/google-setup.md). */
export interface GoogleConfig {
  readonly clientId: string;
  /** Needed by the Picker (phase 4). */
  readonly apiKey: string | undefined;
  readonly projectNumber: string | undefined;
}

/**
 * The narrowest scope that covers the app: only files the app creates or the
 * user opens with it. Sheets accepts it too (see docs/adr/0004-google-sheets.md).
 */
export const GOOGLE_DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

const optionalSetting = z
  .string()
  .optional()
  .transform((value) => (value === undefined || value.trim() === '' ? undefined : value.trim()));

const environmentSchema = z.object({
  VITE_GOOGLE_CLIENT_ID: optionalSetting,
  VITE_GOOGLE_API_KEY: optionalSetting,
  VITE_GOOGLE_PROJECT_NUMBER: optionalSetting,
});

/** The Google settings, or `undefined` when no client id is configured and the app runs device-only. */
export function readGoogleConfig(environment: unknown): GoogleConfig | undefined {
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success || parsed.data.VITE_GOOGLE_CLIENT_ID === undefined) {
    return undefined;
  }
  return {
    clientId: parsed.data.VITE_GOOGLE_CLIENT_ID,
    apiKey: parsed.data.VITE_GOOGLE_API_KEY,
    projectNumber: parsed.data.VITE_GOOGLE_PROJECT_NUMBER,
  };
}
