import { useState } from 'react';
import { useReplaceTripSource } from '../../trips';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import { useGuideImport, type GuideImportOptions } from '../model/v4/useGuideImport';
import { AnswerCheckPanel, type CorrectionGuidance } from './AnswerCheckPanel';

const GUIDE_CORRECTION_GUIDANCE: CorrectionGuidance = {
  label: es.importScreen.guideCorrectionLabel,
  hint: es.importScreen.guideCorrectionHint,
  placeholder: es.guide.placeholder,
};

interface GuideImportPanelProps extends GuideImportOptions {
  readonly tripId: string;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

/** Paste the AI's guide, see it checked against the trip, ask for corrections and save it. */
export function GuideImportPanel({ tripId, onSaved, onCancel, ...options }: GuideImportPanelProps) {
  const guideImport = useGuideImport(options);
  const replaceTripSource = useReplaceTripSource();
  const [hasFailed, setHasFailed] = useState(false);
  const { sourceText } = guideImport;

  async function save() {
    if (sourceText === undefined) {
      return;
    }
    setHasFailed(false);
    const result = await replaceTripSource.mutateAsync({ tripId, sourceText });
    if (result.ok) {
      onSaved();
    } else {
      setHasFailed(true);
    }
  }

  return (
    <AnswerCheckPanel
      text={guideImport.text}
      onTextChange={guideImport.changeText}
      onClear={guideImport.clearText}
      correctionGuidance={GUIDE_CORRECTION_GUIDANCE}
      placeholder={es.guide.placeholder}
      statusMessage={guideImport.isValidating ? es.importScreen.validating : undefined}
      report={guideImport.report}
      correctionMessage={guideImport.correctionMessage}
      saveAction={
        <>
          <Button
            iconName="check"
            isFullWidth
            disabled={sourceText === undefined || replaceTripSource.isPending}
            onClick={() => void save()}
          >
            {es.guide.save}
          </Button>
          {hasFailed && <p role="alert">{es.guide.saveFailed}</p>}
        </>
      }
      onCancel={onCancel}
    />
  );
}
