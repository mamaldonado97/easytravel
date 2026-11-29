import type { ReactNode } from 'react';
import styles from './ui.module.css';

export interface Fact {
  readonly label: string;
  readonly value: ReactNode;
}

interface FactListProps {
  readonly facts: readonly Fact[];
  readonly layout?: 'tiles' | 'table';
}

/** Label/value pairs, as small tiles (day summary) or as a two-column table (place details). */
export function FactList({ facts, layout = 'tiles' }: FactListProps) {
  return (
    <dl className={layout === 'tiles' ? styles.factTiles : styles.factTable}>
      {facts.map((fact) => (
        <div key={fact.label} className={styles.fact}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
