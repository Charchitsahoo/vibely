import type { Person } from './user.ts';

export const ACTIONS = ['wave', 'dance', 'jump', 'celebrate'] as const;
export const REACTIONS = ['heart', 'laugh', 'fire', 'wave'] as const;
export const GIFTS = ['rose', 'cake', 'rocket', 'teddy'] as const;
export const MESSAGE_MAX_LENGTH = 1000;

export type AvatarAction = (typeof ACTIONS)[number];

/** Something that one person sends to another. Everything is free. */
export type Interaction =
  | { kind: 'reaction'; item: (typeof REACTIONS)[number] }
  | { kind: 'gift'; item: (typeof GIFTS)[number] };

export const NOTIFICATION_KINDS = [
  'friend-request',
  'friend-accepted',
  'message',
  'reaction',
  'gift',
] as const;

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

/** Someone who looks at other people. Friends can see more than strangers. */
export interface Viewer {
  id: string;
  friendIds: ReadonlySet<string>;
}

export interface Friendship {
  requesterId: string;
  recipientId: string;
  /** A declined request is kept for a while, so that it cannot be repeated at once. */
  status: 'pending' | 'accepted' | 'declined';
  updatedAt: Date;
}

export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  text: string;
  sentAt: Date;
}

export interface Conversation {
  /** The other person. */
  userId: string;
  lastMessage: Message;
  unread: number;
}

export interface NotificationInput {
  userId: string;
  /** Who caused it. */
  actorId: string;
  kind: NotificationKind;
  /** The reaction or gift. */
  item: string | null;
}

export interface Notification extends NotificationInput {
  id: string;
  /** How often it has happened since the last time it was read. */
  count: number;
  read: boolean;
  createdAt: Date;
}

export type NotificationWithActor = Notification & { actor: Person };

/** The same for both people, whoever is named first. */
export function getPair(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}
