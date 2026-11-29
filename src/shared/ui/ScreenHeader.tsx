import type { ReactNode } from 'react';
import { es } from '../i18n';
import { ButtonLink } from './ButtonLink';
import styles from './ui.module.css';

interface ScreenHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly backTo?: string;
  readonly actions?: ReactNode;
}

export function ScreenHeader({ title, subtitle, backTo, actions }: ScreenHeaderProps) {
  return (
    <header className={styles.screenHeader}>
      {backTo !== undefined && (
        <ButtonLink
          to={backTo}
          variant="ghost"
          isIconOnly
          iconName="arrowLeft"
          aria-label={es.common.back}
        />
      )}
      <div className={styles.screenHeaderText}>
        <h1 className={styles.screenTitle}>{title}</h1>
        {subtitle !== undefined && <p className={styles.screenSubtitle}>{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}
