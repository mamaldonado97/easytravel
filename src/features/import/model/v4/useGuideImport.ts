import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { hideWarnings } from '../validationReport';
import { splitJsonObjects } from './extractJsonValue';
import { buildGuideCorrectionMessage } from './planCorrection';
import { validateGuideText } from './validateGuide';

export interface GuideImportOptions {
  /** The saved trip the guide is for. */
  readonly tripSourceText: string;
  /** The answer kept in the draft, so a reload (going to the AI app and back) keeps it. */
  readonly savedAnswerText: string;
  readonly onAnswerChange: (text: string) => void;
}

/**
 * State of the "paste the guide" step: the pasted text, its validation
 * against the saved trip and the trip document to save with the guide.
 */
export function useGuideImport(options: GuideImportOptions) {
  const { tripSourceText, savedAnswerText, onAnswerChange } = options;
  const [text, setText] = useState(savedAnswerText);
  const deferredText = useDeferredValue(text);
  const validation = useMemo(
    () =>
      deferredText.trim() === ''
        ? undefined
        : validateGuideText({ tripSourceText, text: deferredText }),
    [deferredText, tripSourceText],
  );

  // Every change is kept, also a cut answer: it is what "continúa" builds on.
  useEffect(() => {
    if (text === deferredText && deferredText !== savedAnswerText) {
      onAnswerChange(deferredText);
    }
  }, [text, deferredText, savedAnswerText, onAnswerChange]);

  // A corrected guide comes whole: pasted below the old one, only the newest counts.
  function changeText(newText: string) {
    const objects = splitJsonObjects(newText);
    setText(objects.length > 1 ? (objects.at(-1) ?? newText) : newText);
  }

  const report = validation === undefined ? undefined : hideWarnings(validation.report);
  return {
    text,
    changeText,
    clearText: () => {
      setText('');
    },
    isValidating: text !== deferredText,
    report,
    correctionMessage: report === undefined ? '' : buildGuideCorrectionMessage(report.issues),
    sourceText: validation?.sourceText,
  };
}
