import {
  plannerDraftRecordSchema,
  type EasyTravelDatabase,
  type PlannerDraftRecord,
} from './database';

/** There is one planned trip in progress at a time. */
const PLANNER_DRAFT_ID = 'planner';

export type PlannerDraftContent = Omit<PlannerDraftRecord, 'draftId' | 'updatedAt'>;

export interface ImportDraftStore {
  loadPlannerDraft(): Promise<PlannerDraftRecord | undefined>;
  savePlannerDraft(content: PlannerDraftContent): Promise<PlannerDraftRecord>;
  deletePlannerDraft(): Promise<void>;
}

export function createImportDraftStore(database: EasyTravelDatabase): ImportDraftStore {
  return {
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
