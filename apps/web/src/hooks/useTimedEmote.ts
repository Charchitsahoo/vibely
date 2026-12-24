import { useCallback, useEffect, useState } from 'react';
import type { Emote } from '../types/avatar';

/** Plays an emote for a short while, then returns the avatar to idle. */
export function useTimedEmote(durationMs = 3000) {
  const [performance, setPerformance] = useState<{ emote: Emote; startedAt: number } | null>(null);

  useEffect(() => {
    if (!performance) return;
    const timer = window.setTimeout(() => setPerformance(null), durationMs);
    return () => window.clearTimeout(timer);
  }, [performance, durationMs]);

  const play = useCallback((emote: Emote) => {
    setPerformance({ emote, startedAt: Date.now() });
  }, []);

  return { emote: performance?.emote ?? 'idle', play } as const;
}
