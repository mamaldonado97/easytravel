import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { SectionName } from '../../../schema';
import type { ImportDraftRecord } from '../../../infrastructure/storage';
import { applyCorrectionToDraft } from './applyCorrection';
import { buildAiCorrectionMessage } from './buildAiCorrectionMessage';
import { useImportDraft } from './ImportDraftStoreContext';
import { validateImportText } from './validateImport';

/**
 * State of the import screen once the saved draft is known: the pasted text,
 * its live validation and the draft it is kept in. A full output is saved as
 * the draft as soon as it is pasted; a correction is merged only on request.
 */
export function useImportScreen(initialDraft: ImportDraftRecord | undefined) {
  const { draftQuery, saveDraft, deleteDraft } = useImportDraft();
  const [text, setText] = useState(initialDraft?.text ?? '');
  const [appliedSections, setAppliedSections] = useState<readonly SectionName[]>([]);
  const deferredText = useDeferredValue(text);
  const report = useMemo(
    () => (deferredText.trim() === '' ? undefined : validateImportText(deferredText)),
    [deferredText],
  );
  const draft = draftQuery.data ?? undefined;

  // Waiting for the deferred text to catch up avoids saving a stale text right after a discard.
  const isSettled = text === deferredText;
  const shouldSaveDraft =
    isSettled && report?.kind === 'fullOutput' && deferredText !== draft?.text;
  const { mutate: saveDraftText } = saveDraft;
  useEffect(() => {
    if (shouldSaveDraft) {
      saveDraftText(deferredText);
    }
  }, [shouldSaveDraft, deferredText, saveDraftText]);

  function changeText(newText: string) {
    setAppliedSections([]);
    setText(newText);
  }

  function applyCorrection() {
    if (draft === undefined) {
      return;
    }
    const result = applyCorrectionToDraft(draft.text, text);
    if (result.ok) {
      setText(result.value.text);
      setAppliedSections(result.value.replacedSections);
    }
  }

  function discardDraft() {
    deleteDraft.mutate();
    changeText('');
  }

  return {
    text,
    changeText,
    isValidating: text !== deferredText,
    report,
    hasDraft: draft !== undefined,
    isDraftSaved: draft !== undefined && draft.text === text && report?.kind === 'fullOutput',
    appliedSections,
    applyCorrection,
    discardDraft,
    correctionMessage: report === undefined ? '' : buildAiCorrectionMessage(report.issues),
  };
}
