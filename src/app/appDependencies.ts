import type { TripRepository } from '../domain/trip';
import { validateImportText } from '../features/import';
import {
  createImportDraftStore,
  createLocalTripRepository,
  EasyTravelDatabase,
  type ImportDraftStore,
} from '../infrastructure/storage';

/** Everything the app reaches outside the browser tab: storage now, Google from phase 3. */
export interface AppDependencies {
  readonly tripRepository: TripRepository;
  readonly importDraftStore: ImportDraftStore;
}

/** Wires the real implementations. The trip store validates each trip with the import validator. */
export function createAppDependencies(database = new EasyTravelDatabase()): AppDependencies {
  return {
    tripRepository: createLocalTripRepository({
      database,
      parseTrip: (sourceText) => validateImportText(sourceText).trip,
    }),
    importDraftStore: createImportDraftStore(database),
  };
}
