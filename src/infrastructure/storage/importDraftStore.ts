import {
  importDraftRecordSchema,
  plannerDraftRecordSchema,
  type EasyTravelDatabase,
  type ImportDraftRecord,
  type PlannerDraftRecord,
} from './database';

/** There is one import (v3) and one planned trip (v4) in progress at a time. */
const CURRENT_DRAFT_ID = 'current';
const PLANNER_DRAFT_ID = 'planner';

export type PlannerDraftContent = Omit<PlannerDraftRecord, 'draftId' | 'updatedAt'>;

export interface ImportDraftStore {
  loadDraft(): Promise<ImportDraftRecord | undefined>;
  saveDraft(text: string): Promise<ImportDraftRecord>;
  deleteDraft(): Promise<void>;
  loadPlannerDraft(): Promise<PlannerDraftRecord | undefined>;
  savePlannerDraft(content: PlannerDraftContent): Promise<PlannerDraftRecord>;
  deletePlannerDraft(): Promise<void>;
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
    loadPlannerDraft: async () => {
      const parsed = plannerDraftRecordSchema.safeParse(
        await database.importDrafts.get(PLANNER_DRAFT_ID),
      );
      return parsed.success ? parsed.data : undefined;
    },
    savePlannerDraft: async (content) => {
      const record: PlannerDraftRecord = {
        ...content,
        draftId: PLANNER_DRAFT_ID,
        updatedAt: new Date().toISOString(),
      };
      await database.importDrafts.put(record);
      return record;
    },
    deletePlannerDraft: async () => {
      await database.importDrafts.delete(PLANNER_DRAFT_ID);
    },
  };
}
