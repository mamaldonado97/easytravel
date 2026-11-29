import Dexie, { type Table } from 'dexie';
import { z } from 'zod';

export const DATABASE_NAME = 'easytravel';

const storageRecordSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('device') }),
  z.object({
    kind: z.literal('googleSheet'),
    spreadsheetId: z.string().min(1),
    spreadsheetUrl: z.string(),
    lastSyncedAt: z.string().optional(),
    invalidSheetText: z.string().optional(),
    isShared: z.boolean().default(false),
  }),
]);
export type StorageRecord = z.infer<typeof storageRecordSchema>;

/**
 * A trip on this device: the prompt output it came from (for a Sheet trip,
 * the last valid read of the Sheet), plus the traveller's choices.
 */
export const storedTripRecordSchema = z.object({
  tripId: z.string().min(1),
  sourceText: z.string(),
  /** Device trips: the choices. Sheet trips: the choices not yet written to the Sheet. */
  mealSelections: z.record(z.string(), z.string()),
  // Added after the first records were written; older ones read as "nothing visited".
  visitedStopIds: z.array(z.string()).default([]),
  savedAt: z.string(),
  // Records from before Google Sheets were device-only.
  storage: storageRecordSchema.default({ kind: 'device' }),
});
export type StoredTripRecord = z.infer<typeof storedTripRecordSchema>;

/** The import in progress, kept until it becomes a trip. */
export const importDraftRecordSchema = z.object({
  draftId: z.string().min(1),
  text: z.string(),
  updatedAt: z.string(),
});
export type ImportDraftRecord = z.infer<typeof importDraftRecordSchema>;

/**
 * IndexedDB through Dexie. Rows are typed `unknown` on purpose: whatever comes
 * back from the browser's storage is parsed with Zod before use.
 */
export class EasyTravelDatabase extends Dexie {
  trips!: Table<unknown, string>;
  importDrafts!: Table<unknown, string>;

  constructor(databaseName = DATABASE_NAME) {
    super(databaseName);
    this.version(1).stores({ trips: 'tripId', importDrafts: 'draftId' });
  }
}
