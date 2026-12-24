import type { ReactNode } from 'react';
import { reactions } from '../../data/expressions';
import { useAvatarEffect } from '../../hooks/useSocial';
import type { AvatarEffect } from '../../services/effect-store';
import { cn } from '../../utils/cn';
import { ReactionBurst } from '../avatar/ReactionBurst';
import { getItem } from './social-items';

function getBurst(effect: AvatarEffect): string | null {
  if (effect.kind !== 'action') return getItem(effect).src;
  if (effect.item === 'wave') return reactions.wave.src;
  return effect.item === 'celebrate' ? reactions.celebrate.src : null;
}

/** Moves an avatar on the map, and lets reactions and gifts burst above it. */
export function AvatarEffects({ userId, children }: { userId: string; children: ReactNode }) {
  const effect = useAvatarEffect(userId);
  const burst = effect && getBurst(effect);

  return (
    <>
      <span
        className={cn('block origin-bottom', effect?.kind === 'action' && `avatar-${effect.item}`)}
      >
        {children}
      </span>
      {burst && (
        <ReactionBurst
          key={effect.key}
          src={burst}
          count={effect.kind === 'action' && effect.item === 'wave' ? 1 : 5}
          className="top-0 left-1/2 size-9 -translate-x-1/2"
        />
      )}
    </>
  );
}
