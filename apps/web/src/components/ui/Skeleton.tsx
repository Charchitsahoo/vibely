import { cn } from '../../utils/cn';

/** Takes the place of something that is still loading. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      className={cn('block rounded-lg bg-white/8 motion-safe:animate-pulse', className)}
      aria-hidden="true"
    />
  );
}
