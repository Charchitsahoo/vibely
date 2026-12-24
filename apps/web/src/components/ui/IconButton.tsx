import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { Icon, type IconName } from './Icon';

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  /** Names the button for screen readers, and in its tooltip. */
  label: string;
}

export function IconButton({ icon, label, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full text-ink-soft transition-colors duration-300 hover:bg-white/10 hover:text-ink aria-disabled:opacity-40 aria-expanded:bg-violet aria-expanded:text-white aria-pressed:bg-violet aria-pressed:text-white',
        className,
      )}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}
