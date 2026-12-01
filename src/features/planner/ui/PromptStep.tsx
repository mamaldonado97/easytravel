import { useCopyToClipboard } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import styles from './planner.module.css';

interface PromptStepProps {
  readonly prompt: string;
  readonly onEnterAnswer: () => void;
  readonly onCancel: () => void;
}

/** Step 2: how to use the prompt, the button to copy it and the way on to the answer. */
export function PromptStep({ prompt, onEnterAnswer, onCancel }: PromptStepProps) {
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
        {clipboard.status === 'failed' && (
          <div role="alert">
            <p>{es.planner.promptCopyFailed}</p>
            <textarea
              className={styles.promptText}
              readOnly
              value={prompt}
              aria-label={es.planner.steps.prompt}
            />
          </div>
        )}
      </div>
      <div className={`${styles.actions ?? ''} ${styles.stepFooter ?? ''}`}>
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
