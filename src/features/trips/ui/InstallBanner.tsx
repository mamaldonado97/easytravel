import { useInstallPrompt } from '../../../shared/hooks';
import { es } from '../../../shared/i18n';
import { Button, Icon } from '../../../shared/ui';
import styles from './trips.module.css';

/** Invites to install the app on the home screen, so it opens like an app and works offline. */
export function InstallBanner() {
  const installPrompt = useInstallPrompt();
  if (installPrompt.option === 'none') {
    return null;
  }
  return (
    <aside className={styles.installBanner} aria-label={es.install.label}>
      <Icon name="upload" />
      <div className={styles.installText}>
        <strong>{es.install.title}</strong>
        <p>
          {installPrompt.option === 'browserPrompt'
            ? es.install.description
            : es.install.iosInstructions}
        </p>
      </div>
      <div className={styles.installActions}>
        {installPrompt.option === 'browserPrompt' && (
          <Button onClick={() => void installPrompt.install()}>{es.install.action}</Button>
        )}
        <Button variant="ghost" onClick={installPrompt.dismiss}>
          {installPrompt.option === 'browserPrompt' ? es.install.notNow : es.install.understood}
        </Button>
      </div>
    </aside>
  );
}
