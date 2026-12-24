import * as m from 'framer-motion/m';
import { LogoMark } from '../ui/Logo';

/** Shown while a page or the session is loading. Stays hidden during short waits. */
export function PageLoader() {
  return (
    <m.div
      role="status"
      className="grid min-h-svh place-items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.35, duration: 0.3 }}
    >
      <span className="motion-safe:animate-bob">
        <LogoMark className="size-16" />
      </span>
      <span className="sr-only">Loading</span>
    </m.div>
  );
}
