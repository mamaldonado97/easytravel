import type { ReactNode } from 'react';
import { es } from '../i18n';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import styles from './ui.module.css';

interface EmptyStateProps {
  readonly iconName?: IconName;
  readonly message: string;
  readonly children?: ReactNode;
}

export function EmptyState({ iconName = 'calendar', message, children }: EmptyStateProps) {
  return (
    <div className={styles.status}>
      <Icon name={iconName} size={32} />
      <p>{message}</p>
      {children}
    </div>
  );
}

export function LoadingState() {
  return (
    <div className={styles.status} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <p>{es.common.loading}</p>
    </div>
  );
}

interface ErrorStateProps {
  readonly title?: string;
  readonly message?: string;
  readonly onRetry?: () => void;
  readonly children?: ReactNode;
}

export function ErrorState({
  title = es.common.errorTitle,
  message = es.common.errorDescription,
  onRetry,
  children,
}: ErrorStateProps) {
  return (
    <div className={styles.status} role="alert">
      <Icon name="alert" size={32} />
      <h2 className={styles.statusTitle}>{title}</h2>
      <p>{message}</p>
      {onRetry !== undefined && (
        <Button variant="secondary" onClick={onRetry}>
          {es.common.retry}
        </Button>
      )}
      {children}
    </div>
  );
}

interface OfflineBannerProps {
  readonly savedAtText: string;
}

export function OfflineBanner({ savedAtText }: OfflineBannerProps) {
  return (
    <p className={styles.offlineBanner} role="status">
      <Icon name="wifiOff" size={18} />
      {es.common.offline(savedAtText)}
    </p>
  );
}
