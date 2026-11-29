import { NavLink } from 'react-router';
import styles from './ui.module.css';

export interface TabLink {
  readonly to: string;
  readonly label: string;
  readonly detail?: string;
}

interface TabLinksProps {
  readonly label: string;
  readonly tabs: readonly TabLink[];
}

/** A horizontally scrolling row of links where the current one is highlighted. */
export function TabLinks({ label, tabs }: TabLinksProps) {
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `${styles.tab ?? ''} ${isActive ? (styles.tabActive ?? '') : ''}`
          }
        >
          <span className={styles.tabLabel}>{tab.label}</span>
          {tab.detail !== undefined && <span className={styles.tabDetail}>{tab.detail}</span>}
        </NavLink>
      ))}
    </nav>
  );
}
