import { useEffect, useState } from 'react';

/** Becomes true `delayMs` after the component mounts. */
export function useElapsed(delayMs: number): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setElapsed(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  return elapsed;
}
