import { cn } from '../../utils/cn';

/** Two people meeting at one point on the map, forming a V. */
export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path
        stroke="var(--color-azure)"
        strokeWidth="7.5"
        strokeLinecap="round"
        d="M30 17.5L20 32"
      />
      <path
        stroke="var(--color-violet-bright)"
        strokeWidth="7.5"
        strokeLinecap="round"
        d="M10 17.5L20 32"
      />
      <circle cx="7.5" cy="8" r="4.3" fill="var(--color-violet-bright)" />
      <circle cx="32.5" cy="8" r="4.3" fill="var(--color-azure)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark />
      <span className="font-display text-[1.625rem] leading-none font-bold tracking-[-0.03em]">
        Vibely
      </span>
    </span>
  );
}
