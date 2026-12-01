import { useCopyToClipboard } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import styles from './planner.module.css';

interface PromptStepProps {
  readonly prompt: string;
  readonly onContinue: () => void;
  readonly onEditTrip: () => void;
}

/** Step 2: the prompt to copy into the traveller's own AI assistant. */
export function PromptStep({ prompt, onContinue, onEditTrip }: PromptStepProps) {
  const clipboard = useCopyToClipboard();
  return (
    <>
      <p className={styles.intro}>{es.planner.promptIntro}</p>
      <ul className={styles.tips}>
        {es.planner.promptTips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Button iconName="copy" isFullWidth onClick={() => void clipboard.copy(prompt)}>
          {es.planner.copyPrompt}
        </Button>
        {clipboard.status === 'copied' && <p role="status">{es.planner.promptCopied}</p>}
        {clipboard.status === 'failed' && <p role="alert">{es.planner.promptCopyFailed}</p>}
      </div>
      <details className={styles.promptBox} open={clipboard.status === 'failed'}>
        <summary>
          {es.planner.showPrompt} · {es.planner.promptSize(prompt.length)}
        </summary>
        <textarea
          className={styles.promptText}
          readOnly
          value={prompt}
          aria-label={es.planner.steps.prompt}
        />
      </details>
      <div className={styles.actions}>
        <Button variant="secondary" isFullWidth onClick={onContinue}>
          {es.planner.haveAnswer}
        </Button>
        <Button variant="ghost" isFullWidth onClick={onEditTrip}>
          {es.planner.editTrip}
        </Button>
      </div>
    </>
  );
}
