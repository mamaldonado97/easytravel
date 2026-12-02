import {
  guideDraftRecordSchema,
  plannerDraftRecordSchema,
  type EasyTravelDatabase,
  type GuideDraftRecord,
  type PlannerDraftRecord,
} from './database';

/** There is one planned trip in progress at a time. */
const PLANNER_DRAFT_ID = 'planner';

export type PlannerDraftContent = Omit<PlannerDraftRecord, 'draftId' | 'updatedAt'>;
export type GuideDraftContent = Omit<GuideDraftRecord, 'draftId' | 'updatedAt'>;

function getGuideDraftId(tripId: string): string {
  return `guide:${tripId}`;
}

export interface ImportDraftStore {
  loadPlannerDraft(): Promise<PlannerDraftRecord | undefined>;
  savePlannerDraft(content: PlannerDraftContent): Promise<PlannerDraftRecord>;
  deletePlannerDraft(): Promise<void>;
  loadGuideDraft(tripId: string): Promise<GuideDraftRecord | undefined>;
  saveGuideDraft(tripId: string, content: GuideDraftContent): Promise<GuideDraftRecord>;
  deleteGuideDraft(tripId: string): Promise<void>;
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
    loadGuideDraft: async (tripId) => {
      const parsed = guideDraftRecordSchema.safeParse(
        await database.importDrafts.get(getGuideDraftId(tripId)),
      );
      return parsed.success ? parsed.data : undefined;
    },
    saveGuideDraft: async (tripId, content) => {
      const record: GuideDraftRecord = {
        ...content,
        draftId: getGuideDraftId(tripId),
        updatedAt: new Date().toISOString(),
      };
      await database.importDrafts.put(record);
      return record;
    },
    deleteGuideDraft: async (tripId) => {
      await database.importDrafts.delete(getGuideDraftId(tripId));
    },
  };
}
