import { NavLink } from 'react-router';
import { Icon, type IconName } from './Icon';
import styles from './ui.module.css';

export interface BottomNavItem {
  readonly to: string;
  readonly label: string;
  readonly iconName: IconName;
  /** Overrides route matching, for sections whose URL changes (a day, a meal). */
  readonly isActive?: boolean;
}

interface BottomNavProps {
  readonly label: string;
  readonly items: readonly BottomNavItem[];
}

export function BottomNav({ label, items }: BottomNavProps) {
  return (
    <nav aria-label={label} className={styles.bottomNav}>
      {items.map((item) => (
        <NavLink
          key={item.label}
          to={item.to}
          aria-current={item.isActive === true ? 'page' : undefined}
          className={({ isActive }) =>
            `${styles.bottomNavItem ?? ''} ${(item.isActive ?? isActive) ? (styles.bottomNavItemActive ?? '') : ''}`
          }
        >
          <Icon name={item.iconName} size={22} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
