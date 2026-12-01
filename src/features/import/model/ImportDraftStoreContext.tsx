import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, type ReactNode } from 'react';
import type { ImportDraftStore } from '../../../infrastructure/storage';

const ImportDraftStoreContext = createContext<ImportDraftStore | undefined>(undefined);

interface ImportDraftStoreProviderProps {
  readonly store: ImportDraftStore;
  readonly children: ReactNode;
}

export function ImportDraftStoreProvider({ store, children }: ImportDraftStoreProviderProps) {
  return <ImportDraftStoreContext value={store}>{children}</ImportDraftStoreContext>;
}

/** The device's draft store, for the screens that keep work in progress. */
export function useImportDraftStore(): ImportDraftStore {
  const store = use(ImportDraftStoreContext);
  if (store === undefined) {
    throw new Error('useImportDraftStore must be used inside an ImportDraftStoreProvider');
  }
  return store;
}

const DRAFT_QUERY_KEY = ['importDraft'] as const;

/** The import in progress saved on this device, with operations to update or discard it. */
export function useImportDraft() {
  const store = useImportDraftStore();
  const queryClient = useQueryClient();
  const draftQuery = useQuery({
    queryKey: DRAFT_QUERY_KEY,
    queryFn: async () => (await store.loadDraft()) ?? null,
  });
  const saveDraft = useMutation({
    mutationFn: (text: string) => store.saveDraft(text),
    onSuccess: (record) => {
      queryClient.setQueryData(DRAFT_QUERY_KEY, record);
    },
  });
  const deleteDraft = useMutation({
    mutationFn: () => store.deleteDraft(),
    onSuccess: () => {
      queryClient.setQueryData(DRAFT_QUERY_KEY, null);
    },
  });
  return { draftQuery, saveDraft, deleteDraft };
}
