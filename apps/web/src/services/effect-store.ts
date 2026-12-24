import type { AvatarAction, Interaction } from '../types/social';

export type AvatarEffect = { key: number } & (Interaction | { kind: 'action'; item: AvatarAction });
type NewEffect = Interaction | { kind: 'action'; item: AvatarAction };

const EFFECT_MS = 2_600;

export type EffectStore = ReturnType<typeof createEffectStore>;

/** What avatars on the map are doing right now. Each avatar only listens to its own. */
export function createEffectStore() {
  const effects = new Map<string, AvatarEffect>();
  const listeners = new Set<() => void>();
  let lastKey = 0;

  function notify(): void {
    for (const listener of listeners) listener();
  }

  return {
    get: (userId: string) => effects.get(userId),

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    show(userId: string, effect: NewEffect): void {
      const key = ++lastKey;
      effects.set(userId, { key, ...effect });
      notify();
      window.setTimeout(() => {
        if (effects.get(userId)?.key !== key) return;
        effects.delete(userId);
        notify();
      }, EFFECT_MS);
    },
  };
}
