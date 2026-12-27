import { use, useSyncExternalStore } from 'react';
import { EffectsContext, SocialContext } from '../context/social-context';

/** Friends, chats and notifications of the signed-in person. */
export function useSocial() {
  const social = use(SocialContext);
  if (!social) throw new Error('useSocial needs a SocialProvider above it');
  return social;
}

/** What someone's avatar is doing at the moment. */
export function useAvatarEffect(userId: string) {
  const effects = use(EffectsContext);
  if (!effects) throw new Error('useAvatarEffect needs a SocialProvider above it');
  return useSyncExternalStore(effects.subscribe, () => effects.get(userId));
}
