import { type Expression, gifts, reactions } from '../../data/expressions';
import type {
  AvatarAction,
  GiftId,
  Interaction,
  Notification,
  ReactionId,
} from '../../types/social';

export const REACTIONS: Record<ReactionId, Expression> = {
  heart: reactions.heart,
  laugh: reactions.laugh,
  fire: reactions.fire,
  wave: reactions.wave,
};

export const GIFTS: Record<GiftId, Expression> = {
  rose: gifts.rose,
  cake: gifts.cake,
  rocket: gifts.rocket,
  teddy: gifts.teddy,
};

export const ACTIONS: ReadonlyArray<{ id: AvatarAction; label: string }> = [
  { id: 'wave', label: 'Wave' },
  { id: 'dance', label: 'Dance' },
  { id: 'jump', label: 'Jump' },
  { id: 'celebrate', label: 'Celebrate' },
];

export function getItem({ kind, item }: Interaction): Expression {
  return kind === 'gift' ? GIFTS[item] : REACTIONS[item];
}

/** Says what happened, after the name of the person, and where to go from there. */
export function describeNotification(notification: Notification): {
  text: string;
  image?: string;
  to?: string;
} {
  const { kind, person, count } = notification;
  switch (kind) {
    case 'friend-request':
      return { text: 'wants to be your friend', to: '/friends' };
    case 'friend-accepted':
      return { text: 'is your friend now', to: `/messages/${person.id}` };
    case 'message':
      return {
        text: count > 1 ? `sent you ${count} messages` : 'sent you a message',
        to: `/messages/${person.id}`,
      };
    default: {
      const { label, src } = getItem(notification);
      const times = count > 1 ? ` (${count} times)` : '';
      const what = kind === 'gift' ? 'sent you a gift' : 'sent you a reaction';
      return { text: `${what}: ${label}${times}`, image: src };
    }
  }
}
