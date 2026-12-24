import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface NoticeProps {
  tone: 'problem' | 'success';
  className?: string;
  children: ReactNode;
}

/** A message about something that just happened, announced to screen readers. */
export function Notice({ tone, className, children }: NoticeProps) {
  const problem = tone === 'problem';

  return (
    <p
      role={problem ? 'alert' : 'status'}
      className={cn(
        'flex gap-3 rounded-field px-4 py-3 font-medium',
        problem ? 'bg-danger/12 text-danger' : 'bg-online/12 text-online',
        className,
      )}
    >
      <span className="mt-[0.55em] size-2 shrink-0 rounded-full bg-current" aria-hidden="true" />
      <span className={problem ? 'text-ink' : undefined}>{children}</span>
    </p>
  );
}
