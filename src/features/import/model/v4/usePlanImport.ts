import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { tripRequestSchema, type PlanKey } from '../../../../schema';
import { hideWarnings, type ImportValidationReport } from '../validationReport';
import { extractJsonValue } from './extractJsonValue';
import { buildPlanCorrectionMessage, resolvePastedPlanText } from './planCorrection';
import { buildTripDocumentText } from './tripDocument';
import { validatePlanText } from './validatePlan';

export interface PlanImportOptions {
  /** The trip form as saved with the trip (`solicitud`). */
  readonly requestValue: unknown;
  /** The last complete answer kept in the draft, which corrections are applied to. */
  readonly savedAnswerText: string;
  /** Called with each new complete answer, so the draft keeps it. */
  readonly onCompleteAnswer: (text: string) => void;
}

/** The trip document to save, once the answer is valid. */
function buildSourceText(
  requestValue: unknown,
  report: ImportValidationReport | undefined,
  text: string,
) {
  if (report?.canCreateSheet !== true) {
    return undefined;
  }
  const plan = extractJsonValue(text);
  return plan.ok ? buildTripDocumentText({ request: requestValue, plan: plan.value }) : undefined;
}

/**
 * State of the "paste the AI's answer" step of a v4 trip: the pasted text,
 * its live validation against the form, corrections and what to save.
 */
export function usePlanImport(options: PlanImportOptions) {
  const { requestValue, savedAnswerText, onCompleteAnswer } = options;
  const [text, setText] = useState(savedAnswerText);
  const [appliedKeys, setAppliedKeys] = useState<readonly PlanKey[]>([]);
  const deferredText = useDeferredValue(text);
  const request = useMemo(() => tripRequestSchema.safeParse(requestValue), [requestValue]);
  const report = useMemo(
    () =>
      deferredText.trim() === '' || !request.success
        ? undefined
        : hideWarnings(validatePlanText({ request: request.data, text: deferredText })),
    [deferredText, request],
  );

  // Waiting for the deferred text to catch up avoids saving a stale text right after a change.
  const shouldKeepAnswer =
    text === deferredText && report?.kind === 'fullOutput' && deferredText !== savedAnswerText;
  useEffect(() => {
    if (shouldKeepAnswer) {
      onCompleteAnswer(deferredText);
    }
  }, [shouldKeepAnswer, deferredText, onCompleteAnswer]);

  // A correction is applied as soon as it is pasted, below the answer or on its own.
  function changeText(newText: string) {
    const resolved = resolvePastedPlanText({ text: newText, savedAnswerText });
    setAppliedKeys(resolved.replacedKeys);
    setText(resolved.text);
  }

  /** Empties the box to paste the AI's correction; the saved answer is kept to apply it to. */
  function clearText() {
    setAppliedKeys([]);
    setText('');
  }

  return {
    text,
    changeText,
    isValidating: text !== deferredText,
    report,
    hasSavedAnswer: savedAnswerText.trim() !== '',
    appliedKeys,
    clearText,
    correctionMessage: report === undefined ? '' : buildPlanCorrectionMessage(report.issues),
    sourceText: buildSourceText(requestValue, report, deferredText),
  };
}
