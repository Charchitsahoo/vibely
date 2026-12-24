import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface PinFrameProps {
  tone?: 'white' | 'violet';
  className?: string;
  children: ReactNode;
}

/** The shape of a map marker, around a round portrait. */
export function PinFrame({ tone = 'white', className, children }: PinFrameProps) {
  const color = tone === 'white' ? 'bg-white' : 'bg-violet';

  return (
    <span className={cn('relative block aspect-square', className)}>
      <span
        className={cn(
          'absolute bottom-[-9%] left-1/2 size-[34%] -translate-x-1/2 rotate-45 rounded-[22%] transition-colors duration-300',
          color,
        )}
        aria-hidden="true"
      />
      <span
        className={cn(
          'absolute inset-0 rounded-full p-[6%] shadow-float transition-colors duration-300',
          color,
        )}
      >
        <span
          className={cn('block size-full rounded-full', tone === 'violet' && 'ring-2 ring-white')}
        >
          {children}
        </span>
      </span>
    </span>
  );
}
