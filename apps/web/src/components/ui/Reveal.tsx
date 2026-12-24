import * as m from 'framer-motion/m';
import type { ReactNode } from 'react';
import { EASE_SOFT } from '../../utils/motion';

interface RevealProps {
  children: ReactNode;
  /** Seconds to wait once the element has scrolled into view. */
  delay?: number;
  className?: string;
}

/** Fades content in the first time it scrolls into view. */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.8, delay, ease: EASE_SOFT }}
    >
      {children}
    </m.div>
  );
}
