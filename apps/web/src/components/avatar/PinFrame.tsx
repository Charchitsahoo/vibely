import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

/** The shape of a map marker, around a round portrait. */
export function PinFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('relative block aspect-square', className)}>
      <span
        className="absolute bottom-[-9%] left-1/2 size-[34%] -translate-x-1/2 rotate-45 rounded-[22%] bg-white"
        aria-hidden="true"
      />
      <span className="absolute inset-0 rounded-full bg-white p-[6%] shadow-float">{children}</span>
    </span>
  );
}
