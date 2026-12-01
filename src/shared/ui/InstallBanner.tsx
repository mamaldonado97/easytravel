import { useCopyToClipboard, useInstallPrompt, type InstallOption } from '../hooks';
import { es } from '../i18n';
import { Button } from './Button';
import { Icon } from './Icon';
import styles from './InstallBanner.module.css';

/** The app's home page, so the copied link opens the start screen rather than a single trip. */
function getAppHomeUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

function describeInstallOption(option: Exclude<InstallOption, 'none'>): string {
  switch (option) {
    case 'browserPrompt':
      return es.install.description;
    case 'iosInstructions':
      return es.install.iosInstructions;
    case 'iosOpenInSafari':
      return es.install.iosOpenInSafari;
  }
}

/** Invites to install the app on the home screen, so it opens like an app and works offline. */
export function InstallBanner() {
  const installPrompt = useInstallPrompt();
  const clipboard = useCopyToClipboard();
  const option = installPrompt.option;
  if (option === 'none') {
    return null;
  }
  return (
    <aside className={styles.installBanner} aria-label={es.install.label}>
      <Icon name="upload" />
      <div className={styles.installText}>
        <strong>{es.install.title}</strong>
        <p>{describeInstallOption(option)}</p>
        {clipboard.status === 'copied' && <p role="status">{es.install.linkCopied}</p>}
        {clipboard.status === 'failed' && <p role="status">{es.install.copyLinkFailed}</p>}
      </div>
      <div className={styles.installActions}>
        {option === 'browserPrompt' && (
          <Button onClick={() => void installPrompt.install()}>{es.install.action}</Button>
        )}
        {option === 'iosOpenInSafari' && (
          <Button iconName="copy" onClick={() => void clipboard.copy(getAppHomeUrl())}>
            {es.install.copyLink}
          </Button>
        )}
        <Button variant="ghost" onClick={installPrompt.dismiss}>
          {option === 'browserPrompt' ? es.install.notNow : es.install.understood}
        </Button>
      </div>
    </aside>
  );
}
