import type { Person } from './person';

export type AvatarAction = 'wave' | 'dance' | 'jump' | 'celebrate';
export type ReactionId = 'heart' | 'laugh' | 'fire' | 'wave';
export type GiftId = 'rose' | 'cake' | 'rocket' | 'teddy';

export type Interaction = { kind: 'reaction'; item: ReactionId } | { kind: 'gift'; item: GiftId };

export interface FriendLists {
  friends: Person[];
  /** People who are waiting for an answer. */
  incoming: Person[];
  outgoing: Person[];
}

export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  text: string;
  sentAt: string;
}

export interface ChatSummary {
  /** The friend. */
  userId: string;
  lastMessage: Message;
  unread: number;
}

interface NotificationBase {
  id: string;
  person: Person;
  /** How often it has happened since it was last read. */
  count: number;
  read: boolean;
  createdAt: string;
}

export type Notification = NotificationBase &
  (Interaction | { kind: 'friend-request' | 'friend-accepted' | 'message'; item: null });
