import { createContext } from 'react';
import type { ApiError } from '../services/api';
import type { EffectStore } from '../services/effect-store';
import type { ChatSummary, FriendLists, Notification } from '../types/social';

export type FriendState = 'none' | 'incoming' | 'outgoing' | 'friends';

interface Loaded<T> {
  /** Undefined until it has been loaded. */
  data: T | undefined;
  error: ApiError | undefined;
  reload: () => void;
}

export interface SocialContextValue {
  friends: Loaded<FriendLists>;
  chats: Loaded<{ conversations: ChatSummary[] }>;
  notifications: Loaded<{ notifications: Notification[]; unread: number }>;
  /** Grows whenever a friendship starts or ends, which changes who can be seen. */
  friendChanges: number;
  /** Numbers for the navigation. */
  unread: { requests: number; messages: number; notifications: number };
  getFriendState: (id: string) => FriendState;
}

export const SocialContext = createContext<SocialContextValue | null>(null);

/** Separate, so that a new message does not make every marker on the map render again. */
export const EffectsContext = createContext<EffectStore | null>(null);
