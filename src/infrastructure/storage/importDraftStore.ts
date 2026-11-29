import {
  importDraftRecordSchema,
  type EasyTravelDatabase,
  type ImportDraftRecord,
} from './database';

/** There is one import in progress at a time. */
const CURRENT_DRAFT_ID = 'current';

export interface ImportDraftStore {
  loadDraft(): Promise<ImportDraftRecord | undefined>;
  saveDraft(text: string): Promise<ImportDraftRecord>;
  deleteDraft(): Promise<void>;
}

export function createImportDraftStore(database: EasyTravelDatabase): ImportDraftStore {
  return {
    loadDraft: async () => {
      const parsed = importDraftRecordSchema.safeParse(
        await database.importDrafts.get(CURRENT_DRAFT_ID),
      );
      return parsed.success ? parsed.data : undefined;
    },
    saveDraft: async (text) => {
      const record: ImportDraftRecord = {
        draftId: CURRENT_DRAFT_ID,
        text,
        updatedAt: new Date().toISOString(),
      };
      await database.importDrafts.put(record);
      return record;
    },
    deleteDraft: async () => {
      await database.importDrafts.delete(CURRENT_DRAFT_ID);
    },
  };
}
