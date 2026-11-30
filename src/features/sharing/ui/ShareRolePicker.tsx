import type { ShareRole } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import styles from './sharing.module.css';

const SHARE_ROLES: readonly ShareRole[] = ['reader', 'writer'];

interface ShareRolePickerProps {
  /** Keeps the radio groups of different forms apart. */
  readonly name: string;
  readonly role: ShareRole;
  readonly onChange: (role: ShareRole) => void;
}

export function ShareRolePicker({ name, role, onChange }: ShareRolePickerProps) {
  return (
    <fieldset className={styles.roles}>
      <legend className={styles.label}>{es.sharing.roleLegend}</legend>
      {SHARE_ROLES.map((shareRole) => (
        <label key={shareRole} className={styles.role}>
          <input
            type="radio"
            name={name}
            value={shareRole}
            checked={role === shareRole}
            onChange={() => {
              onChange(shareRole);
            }}
          />
          {es.sharing.roles[shareRole]}
        </label>
      ))}
    </fieldset>
  );
}
