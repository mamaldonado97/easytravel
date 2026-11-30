import { NavLink } from 'react-router';
import { Icon, type IconName } from './Icon';
import styles from './ui.module.css';

export interface BottomNavItem {
  readonly to: string;
  readonly label: string;
  readonly iconName: IconName;
  /** Overrides route matching, for sections whose URL changes (a day, a meal). */
  readonly isActive?: boolean;
  /** A count shown on the icon (things pending); hidden when zero or absent. */
  readonly badge?: { readonly count: number; readonly accessibleLabel: string };
}

interface BottomNavProps {
  readonly label: string;
  readonly items: readonly BottomNavItem[];
}

function hasBadge(item: BottomNavItem): boolean {
  return item.badge !== undefined && item.badge.count > 0;
}

export function BottomNav({ label, items }: BottomNavProps) {
  return (
    <nav aria-label={label} className={styles.bottomNav}>
      {items.map((item) => (
        <NavLink
          key={item.label}
          to={item.to}
          aria-current={item.isActive === true ? 'page' : undefined}
          aria-label={hasBadge(item) ? item.badge?.accessibleLabel : undefined}
          className={({ isActive }) =>
            `${styles.bottomNavItem ?? ''} ${(item.isActive ?? isActive) ? (styles.bottomNavItemActive ?? '') : ''}`
          }
        >
          <span className={styles.bottomNavIcon}>
            <Icon name={item.iconName} size={22} />
            {hasBadge(item) && (
              <span className={styles.bottomNavBadge} aria-hidden="true">
                {item.badge?.count}
              </span>
            )}
          </span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
