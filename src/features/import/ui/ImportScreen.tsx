import { useNavigate } from 'react-router';
import { useSaveTrip } from '../../trips';
import { useCopyToClipboard } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { Button, EmptyState, LoadingState, ScreenHeader } from '../../../shared/ui';
import type { ImportDraftRecord } from '../../../infrastructure/storage';
import { useImportDraft } from '../model/ImportDraftStoreContext';
import { useImportScreen } from '../model/useImportScreen';
import { ValidationReport } from './ValidationReport';
import styles from './import.module.css';

/** Paste the prompt output, see it validated layer by layer, fix it with the AI and save the trip. */
export function ImportScreen() {
  const { draftQuery } = useImportDraft();
  if (draftQuery.isPending) {
    return <LoadingState />;
  }
  // The editor starts from the saved draft, so it is only mounted once the draft is known.
  return <ImportEditor initialDraft={draftQuery.data ?? undefined} />;
}

function ImportEditor({ initialDraft }: { readonly initialDraft: ImportDraftRecord | undefined }) {
  const screen = useImportScreen(initialDraft);
  const saveTrip = useSaveTrip();
  const clipboard = useCopyToClipboard();
  const navigate = useNavigate();
  const { report } = screen;
  const hasErrors = report?.issues.some((issue) => issue.severity === 'error') === true;

  function save() {
    saveTrip.mutate(screen.text, {
      onSuccess: (result) => {
        if (result.ok) {
          screen.discardDraft();
          void navigate(routes.trip(result.value.tripId));
        }
      },
    });
  }

  return (
    <main className={styles.page}>
      <ScreenHeader title={es.importScreen.title} backTo={routes.home()} />
      <p className={styles.instructions}>{es.importScreen.instructions}</p>
      <label className={styles.textareaLabel} htmlFor="import-text">
        {es.importScreen.textareaLabel}
      </label>
      <textarea
        id="import-text"
        className={styles.textarea}
        value={screen.text}
        placeholder={es.importScreen.placeholder}
        spellCheck={false}
        onChange={(event) => {
          screen.changeText(event.target.value);
        }}
      />
      <p className={styles.statusLine} aria-live="polite">
        {screen.isValidating && es.importScreen.validating}
        {!screen.isValidating && screen.isDraftSaved && es.importScreen.draftSaved}
        {screen.appliedSections.length > 0 &&
          es.importScreen.correctionApplied(screen.appliedSections)}
      </p>

      {report?.kind === 'correction' && (
        <div className={styles.notice} role="status">
          <p>
            {screen.hasDraft
              ? es.importScreen.correctionDetected
              : es.importScreen.noDraftForCorrection}
          </p>
          {screen.hasDraft && (
            <Button onClick={screen.applyCorrection} disabled={hasErrors}>
              {es.importScreen.applyCorrection}
            </Button>
          )}
        </div>
      )}

      {report === undefined ? (
        <EmptyState iconName="upload" message={es.importScreen.emptyState} />
      ) : (
        <ValidationReport report={report} />
      )}

      <div className={styles.footerActions}>
        {hasErrors && (
          <Button
            variant="secondary"
            iconName="copy"
            isFullWidth
            onClick={() => void clipboard.copy(screen.correctionMessage)}
          >
            {es.importScreen.copyCorrection}
          </Button>
        )}
        {clipboard.status === 'copied' && <p role="status">{es.importScreen.correctionCopied}</p>}
        {clipboard.status === 'failed' && (
          <div role="alert">
            <p>{es.importScreen.copyFailed}</p>
            <textarea className={styles.fallbackText} readOnly value={screen.correctionMessage} />
          </div>
        )}
        <Button
          iconName="check"
          isFullWidth
          disabled={report?.canCreateSheet !== true || saveTrip.isPending}
          onClick={save}
          aria-describedby="save-hint"
        >
          {es.importScreen.saveTrip}
        </Button>
        <p id="save-hint" className={styles.hint}>
          {es.importScreen.saveTripHint}
        </p>
        {(saveTrip.isError || saveTrip.data?.ok === false) && (
          <p role="alert">{es.importScreen.saveFailed}</p>
        )}
        {screen.hasDraft && (
          <Button variant="danger" iconName="trash" onClick={screen.discardDraft}>
            {es.importScreen.discardDraft}
          </Button>
        )}
      </div>
    </main>
  );
}
