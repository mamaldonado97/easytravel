import type { ReactNode } from 'react';
import styles from './ui.module.css';

interface CardProps {
  readonly children: ReactNode;
  readonly tone?: 'light' | 'dark';
  readonly title?: string;
  readonly as?: 'section' | 'article' | 'div';
}

/** A white (or dark, for "Siguiente") rounded panel. A title makes it a labelled region. */
export function Card({ children, tone = 'light', title, as: Element = 'section' }: CardProps) {
  const className = `${styles.card ?? ''} ${tone === 'dark' ? (styles.cardDark ?? '') : ''}`;
  return (
    <Element className={className}>
      {title !== undefined && <h2 className={styles.cardTitle}>{title}</h2>}
      {children}
    </Element>
  );
}
