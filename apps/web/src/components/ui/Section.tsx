import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Reveal } from './Reveal';

interface SectionProps {
  id?: string;
  /** Id of the heading that names the section for assistive technology. */
  labelledBy: string;
  className?: string;
  children: ReactNode;
}

export function Section({ id, labelledBy, className, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn('relative px-gutter py-section', className)}
    >
      <div className="mx-auto max-w-page">{children}</div>
    </section>
  );
}

interface SectionHeadingProps {
  id: string;
  title: ReactNode;
  lead?: ReactNode;
  className?: string;
}

export function SectionHeading({ id, title, lead, className }: SectionHeadingProps) {
  return (
    <Reveal className={cn('max-w-2xl', className)}>
      <h2 id={id} className="text-title">
        {title}
      </h2>
      {lead && <p className="mt-5 max-w-xl text-lead text-ink-soft">{lead}</p>}
    </Reveal>
  );
}
