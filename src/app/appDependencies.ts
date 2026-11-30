import type { TripRepository } from '../domain/trip';
import { validateImportText } from '../features/import';
import {
  createAccountServices,
  readFirebaseConfig,
  type AccountServices,
} from '../infrastructure/firebase';
import {
  createImportDraftStore,
  createTripRepository,
  EasyTravelDatabase,
  type ImportDraftStore,
} from '../infrastructure/storage';

/** Everything the app reaches outside the browser tab. */
export interface AppDependencies {
  /** The trips kept on this device, used without an account. */
  readonly tripRepository: TripRepository;
  readonly importDraftStore: ImportDraftStore;
  /** Accounts (Firebase). Absent when `VITE_FIREBASE_*` is not configured: the app is device-only. */
  readonly accountServices: AccountServices | undefined;
}

export interface AppDependencyOverrides {
  readonly database?: EasyTravelDatabase;
  readonly accountServices?: AccountServices | undefined;
}

function createAccounts(): AccountServices | undefined {
  const firebaseConfig = readFirebaseConfig(import.meta.env);
  return firebaseConfig === undefined ? undefined : createAccountServices(firebaseConfig);
}

/**
 * Wires the real implementations. The trip store validates each trip with
 * the import validator; tests override storage and accounts with fakes.
 */
export function createAppDependencies(overrides: AppDependencyOverrides = {}): AppDependencies {
  const database = overrides.database ?? new EasyTravelDatabase();
  return {
    tripRepository: createTripRepository({
      database,
      parseTrip: (sourceText) => validateImportText(sourceText).trip,
    }),
    importDraftStore: createImportDraftStore(database),
    accountServices: 'accountServices' in overrides ? overrides.accountServices : createAccounts(),
  };
}
