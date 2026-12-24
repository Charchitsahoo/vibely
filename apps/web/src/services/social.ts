import type {
  AvatarAction,
  ChatSummary,
  FriendLists,
  Interaction,
  Message,
  Notification,
} from '../types/social';
import { callApi } from './api';

export const fetchFriends = (signal: AbortSignal) => callApi<FriendLists>('/friends', { signal });

export const requestFriend = (userId: string) =>
  callApi('/friends/requests', { method: 'POST', body: { userId } });

export const acceptFriend = (id: string) =>
  callApi(`/friends/requests/${id}/accept`, { method: 'POST' });

/** Declines a request, or takes back one that was sent. */
export const dismissRequest = (id: string) =>
  callApi(`/friends/requests/${id}`, { method: 'DELETE' });

export const removeFriend = (id: string) => callApi(`/friends/${id}`, { method: 'DELETE' });

export const fetchChats = (signal: AbortSignal) =>
  callApi<{ conversations: ChatSummary[] }>('/chats', { signal });

export function fetchMessages(id: string, before?: string, signal?: AbortSignal) {
  const query = before ? `?before=${before}` : '';
  return callApi<{ messages: Message[]; hasMore: boolean }>(`/chats/${id}/messages${query}`, {
    signal,
  });
}

export async function sendMessage(id: string, text: string): Promise<Message> {
  const body = { text };
  const { message } = await callApi<{ message: Message }>(`/chats/${id}/messages`, {
    method: 'POST',
    body,
  });
  return message;
}

export const markChatRead = (id: string) => callApi(`/chats/${id}/read`, { method: 'POST' });

export const fetchNotifications = (signal: AbortSignal) =>
  callApi<{ notifications: Notification[]; unread: number }>('/notifications', { signal });

/** Without an ID, all of them. */
export const markNotificationsRead = (id?: string) =>
  callApi('/notifications/read', { method: 'POST', body: { id } });

export const doAction = (action: AvatarAction) =>
  callApi('/interactions/actions', { method: 'POST', body: { action } });

export const sendInteraction = (userId: string, interaction: Interaction) =>
  callApi('/interactions', { method: 'POST', body: { userId, ...interaction } });
