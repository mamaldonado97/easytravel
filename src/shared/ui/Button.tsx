import type { ButtonHTMLAttributes } from 'react';
import { getButtonClassName, type ButtonLook } from './buttonClassName';
import { Icon, type IconName } from './Icon';

type ButtonProps = ButtonLook &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
    readonly iconName?: IconName | undefined;
  };

/** A real `<button>`. Icon-only buttons must pass `aria-label`. */
export function Button({
  variant,
  isFullWidth,
  isIconOnly,
  iconName,
  children,
  type = 'button',
  ...buttonAttributes
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClassName({ variant, isFullWidth, isIconOnly })}
      {...buttonAttributes}
    >
      {iconName !== undefined && <Icon name={iconName} />}
      {children}
    </button>
  );
}
