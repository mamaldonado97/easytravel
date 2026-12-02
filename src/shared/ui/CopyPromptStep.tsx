import { useCopyToClipboard } from '../hooks';
import { es } from '../i18n';
import { Button } from './Button';
import styles from './CopyPromptStep.module.css';

interface CopyPromptStepProps {
  readonly intro: string;
  readonly tips: readonly string[];
  readonly prompt: string;
  readonly onEnterAnswer: () => void;
  readonly onCancel: () => void;
}

/** How to use a prompt for the AI, the button to copy it and the way on to its answer. */
export function CopyPromptStep({
  intro,
  tips,
  prompt,
  onEnterAnswer,
  onCancel,
}: CopyPromptStepProps) {
  const clipboard = useCopyToClipboard();
  return (
    <>
      <p className={styles.intro}>{intro}</p>
      <ul className={styles.tips}>
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Button iconName="copy" isFullWidth onClick={() => void clipboard.copy(prompt)}>
          {es.planner.copyPrompt}
        </Button>
        {clipboard.status === 'copied' && <p role="status">{es.planner.promptCopied}</p>}
        {clipboard.status === 'failed' && (
          <div role="alert">
            <p>{es.planner.promptCopyFailed}</p>
            <textarea
              className={styles.promptText}
              readOnly
              value={prompt}
              aria-label={es.planner.copyPrompt}
            />
          </div>
        )}
      </div>
      <div className={`${styles.actions ?? ''} ${styles.footer ?? ''}`}>
        <Button variant="secondary" isFullWidth onClick={onEnterAnswer}>
          {es.planner.enterAnswer}
        </Button>
        <Button variant="ghost" isFullWidth onClick={onCancel}>
          {es.planner.cancel}
        </Button>
      </div>
    </>
  );
}
