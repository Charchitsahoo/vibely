import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface StoryBeat {
  beat: number;
  setBeat: (beat: number) => void;
}

/**
 * Steps through a looping sequence of illustrated moments. It only advances while
 * `active` is true, and never advances on its own when reduced motion is preferred.
 */
export function useStoryBeat(length: number, intervalMs: number, active: boolean): StoryBeat {
  const reducedMotion = useReducedMotion();
  const [beat, setBeat] = useState(0);
  const running = active && !reducedMotion;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setBeat((current) => (current + 1) % length), intervalMs);
    return () => window.clearTimeout(timer);
  }, [running, beat, length, intervalMs]);

  return { beat, setBeat };
}
