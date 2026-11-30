import type { ReactNode } from 'react';
import styles from './ui.module.css';

export type BadgeTone = 'free' | 'exterior' | 'paid' | 'meal' | 'done' | 'error' | 'neutral';

interface BadgeProps {
  readonly tone: BadgeTone;
  readonly children: ReactNode;
}

export function Badge({ tone, children }: BadgeProps) {
  return (
    <span className={`${styles.badge ?? ''} ${styles[`badge-${tone}`] ?? ''}`}>{children}</span>
  );
}
