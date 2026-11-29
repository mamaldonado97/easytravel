import type { TripRepository } from '../domain/trip';
import { validateImportText } from '../features/import';
import {
  createDriveGateway,
  createGoogleApiClient,
  createGoogleAuthSession,
  createGooglePicker,
  createSheetsGateway,
  readGoogleConfig,
  type GoogleAuthSession,
  type GoogleConfig,
  type SpreadsheetPicker,
} from '../infrastructure/google';
import {
  createImportDraftStore,
  createTripRepository,
  EasyTravelDatabase,
  type GoogleGateways,
  type ImportDraftStore,
} from '../infrastructure/storage';

/** Everything the app reaches outside the browser tab. */
export interface AppDependencies {
  readonly tripRepository: TripRepository;
  readonly importDraftStore: ImportDraftStore;
  /** Absent when Google is not configured (no `VITE_GOOGLE_CLIENT_ID`): the app is device-only. */
  readonly googleAuth: GoogleAuthSession | undefined;
  /** Absent without an API key and project number: shared trips cannot be opened. */
  readonly googlePicker: SpreadsheetPicker | undefined;
}

export interface AppDependencyOverrides {
  readonly database?: EasyTravelDatabase;
  readonly googleAuth?: GoogleAuthSession;
  readonly googleGateways?: GoogleGateways;
  readonly googleConfig?: GoogleConfig | undefined;
  readonly googlePicker?: SpreadsheetPicker;
}

function createPicker(
  config: GoogleConfig | undefined,
  googleAuth: GoogleAuthSession | undefined,
): SpreadsheetPicker | undefined {
  if (
    config?.apiKey === undefined ||
    config.projectNumber === undefined ||
    googleAuth === undefined
  ) {
    return undefined;
  }
  return createGooglePicker({
    apiKey: config.apiKey,
    appId: config.projectNumber,
    getAccessToken: () => googleAuth.getAccessToken(),
  });
}

function createGoogleGateways(googleAuth: GoogleAuthSession): GoogleGateways {
  const client = createGoogleApiClient(() => googleAuth.getAccessToken());
  return { sheets: createSheetsGateway(client), drive: createDriveGateway(client) };
}

/**
 * Wires the real implementations. The trip store validates each trip with
 * the import validator; tests override storage and Google with fakes.
 */
export function createAppDependencies(overrides: AppDependencyOverrides = {}): AppDependencies {
  const database = overrides.database ?? new EasyTravelDatabase();
  const config =
    'googleConfig' in overrides ? overrides.googleConfig : readGoogleConfig(import.meta.env);
  const googleAuth =
    overrides.googleAuth ??
    (config === undefined ? undefined : createGoogleAuthSession(config.clientId));
  const google =
    googleAuth === undefined
      ? undefined
      : (overrides.googleGateways ?? createGoogleGateways(googleAuth));
  return {
    tripRepository: createTripRepository({
      database,
      parseTrip: (sourceText) => validateImportText(sourceText).trip,
      google,
    }),
    importDraftStore: createImportDraftStore(database),
    googleAuth,
    googlePicker: overrides.googlePicker ?? createPicker(config, googleAuth),
  };
}
