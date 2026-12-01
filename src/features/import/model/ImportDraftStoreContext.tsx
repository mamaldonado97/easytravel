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
