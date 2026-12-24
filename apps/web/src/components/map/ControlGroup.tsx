import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { FLOATING } from './floating';

interface ControlGroupProps {
  label: string;
  children: ReactNode;
}

/** Buttons that float on the map and belong together. */
export function ControlGroup({ label, children }: ControlGroupProps) {
  return (
    <div role="group" aria-label={label} className={cn('relative flex', FLOATING)}>
      {children}
    </div>
  );
}
