import type { ReactNode } from 'react';
import styles from './ui.module.css';

export interface Fact {
  readonly label: string;
  readonly value: ReactNode;
}

interface FactListProps {
  readonly facts: readonly Fact[];
  readonly layout?: 'strip' | 'tiles' | 'table';
}

const LAYOUT_CLASSES = {
  strip: styles.factStrip,
  tiles: styles.factTiles,
  table: styles.factTable,
} as const;

/**
 * Label/value pairs: one card with a row of short columns, the first wider
 * (day summary); small tiles; or a two-column table (place details).
 */
export function FactList({ facts, layout = 'tiles' }: FactListProps) {
  return (
    <dl className={LAYOUT_CLASSES[layout]}>
      {facts.map((fact) => (
        <div key={fact.label} className={styles.fact}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
