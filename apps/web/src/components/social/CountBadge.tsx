import { cn } from '../../utils/cn';

interface CountBadgeProps {
  count: number;
  /** What is counted, for screen readers. */
  label: string;
  className?: string;
}

/** How many new things there are. Nothing at all when there are none. */
export function CountBadge({ count, label, className }: CountBadgeProps) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        'grid h-5 min-w-5 place-items-center rounded-full bg-violet px-1.5 text-xs font-bold text-white tabular-nums',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
      <span className="sr-only"> {label}</span>
    </span>
  );
}
