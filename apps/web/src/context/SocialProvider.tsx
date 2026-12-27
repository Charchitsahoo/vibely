import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { Toasts } from '../components/social/Toasts';
import { useRequest } from '../hooks/useRequest';
import { useSocket, useSocketEvent } from '../hooks/useSocket';
import { createEffectStore } from '../services/effect-store';
import { fetchChats, fetchFriends, fetchNotifications } from '../services/social';
import { EffectsContext, SocialContext, type SocialContextValue } from './social-context';

/** Several events often arrive together. */
const DELAY = { delay: 150 };
/** As long as a gift flies across the map. */
export const GIFT_FLIGHT_MS = 1_100;

/** Keeps friends, chats and notifications up to date on every page. */
export function SocialProvider({ children }: { children: ReactNode }) {
  const { reconnections, store } = useSocket();
  const [effects] = useState(createEffectStore);
  const [friendChanges, setFriendChanges] = useState(0);
  // Whatever happened while the connection was lost is missing.
  const friends = useRequest(`friends ${reconnections}`, fetchFriends, DELAY);
  const chats = useRequest(`chats ${reconnections}`, fetchChats, DELAY);
  const notifications = useRequest(`notifications ${reconnections}`, fetchNotifications, DELAY);

  useSocketEvent('friends:changed', ({ id, friends: areFriends }) => {
    friends.reload();
    if (areFriends === null) return;
    if (!areFriends) store.removeSpot(id);
    chats.reload();
    setFriendChanges((count) => count + 1);
  });
  useSocketEvent('message:new', chats.reload);
  useSocketEvent('messages:read', chats.reload);
  useSocketEvent('notification:new', notifications.reload);
  useSocketEvent('notifications:read', notifications.reload);
  useSocketEvent('avatar:action', ({ id, action }) => {
    effects.show(id, { kind: 'action', item: action });
  });
  useSocketEvent('interaction:new', ({ to, kind, item }) => {
    if (kind === 'reaction') effects.show(to, { kind, item });
    else window.setTimeout(() => effects.show(to, { kind, item }), GIFT_FLIGHT_MS);
  });

  const lists = friends.data;
  const getFriendState = useCallback<SocialContextValue['getFriendState']>(
    (id) => {
      const has = (people = lists?.friends) => people?.some((person) => person.id === id);
      if (has()) return 'friends';
      if (has(lists?.incoming)) return 'incoming';
      return has(lists?.outgoing) ? 'outgoing' : 'none';
    },
    [lists],
  );

  const unread = useMemo(
    () => ({
      requests: lists?.incoming.length ?? 0,
      messages: chats.data?.conversations.reduce((sum, chat) => sum + chat.unread, 0) ?? 0,
      notifications: notifications.data?.unread ?? 0,
    }),
    [lists, chats.data, notifications.data],
  );

  const value: SocialContextValue = {
    friends,
    chats,
    notifications,
    friendChanges,
    unread,
    getFriendState,
  };
  return (
    <SocialContext value={value}>
      <EffectsContext value={effects}>{children}</EffectsContext>
      <Toasts />
    </SocialContext>
  );
}
