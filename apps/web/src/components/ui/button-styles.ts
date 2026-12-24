import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'light';
export type ButtonSize = 'md' | 'lg';

const BASE =
  'group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition duration-300 ease-soft active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-violet text-white shadow-violet hover:bg-violet-bright',
  secondary: 'border border-white/16 bg-white/6 text-ink hover:border-white/32 hover:bg-white/12',
  ghost: 'text-ink-soft hover:bg-white/8 hover:text-ink',
  light: 'bg-white text-violet-deep hover:bg-violet-soft',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'h-11 px-5 text-[0.9375rem]',
  lg: 'h-14 px-7 text-lg',
};

/** Shared by buttons and links so both look identical. */
export function buttonStyles(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}
