import type { ComponentProps } from 'react';
import { getButtonClassName, type ButtonLook } from './buttonClassName';
import { Icon, type IconName } from './Icon';

type ButtonProps = ButtonLook &
  Omit<ComponentProps<'button'>, 'className'> & {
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
