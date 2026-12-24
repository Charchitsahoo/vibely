import { EventEmitter } from 'node:events';
import type { AvatarAction, Interaction, Message, NotificationWithActor } from '../types/social.ts';
import type { User } from '../types/user.ts';

interface SocialEventMap {
  /** Something changed between two people. Whether they are friends now, if that changed. */
  friendship: [{ userIds: [string, string]; friends: boolean | null }];
  message: [Message];
  /** Someone has read everything from another person. */
  'messages-read': [{ userId: string; otherId: string }];
  notification: [{ notification: NotificationWithActor; unread: number }];
  'notifications-read': [{ userId: string }];
  action: [{ user: User; action: AvatarAction }];
  interaction: [{ sender: User; recipientId: string; interaction: Interaction }];
}

export type SocialEvents = ReturnType<typeof createSocialEvents>;

/** Tells the real-time connections what the REST API has saved. */
export function createSocialEvents() {
  return new EventEmitter<SocialEventMap>();
}
