import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonLook {
  readonly variant?: ButtonVariant | undefined;
  readonly isFullWidth?: boolean | undefined;
  readonly isIconOnly?: boolean | undefined;
}

/** Shared look of buttons and links styled as buttons. */
export function getButtonClassName({ variant = 'primary', isFullWidth, isIconOnly }: ButtonLook) {
  return [
    styles.button,
    styles[variant],
    isFullWidth === true ? styles.fullWidth : '',
    isIconOnly === true ? styles.iconOnly : '',
  ]
    .filter((className) => className !== undefined && className !== '')
    .join(' ');
}
