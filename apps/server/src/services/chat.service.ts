import type { MessageRepository } from '../repositories/message.repository.ts';
import type { Conversation, Message } from '../types/social.ts';
import { HttpError } from '../utils/http-error.ts';
import type { FriendService } from './friend.service.ts';
import type { NotificationService } from './notification.service.ts';
import type { SocialEvents } from './social-events.ts';

const PAGE_SIZE = 40;

export type ChatService = ReturnType<typeof createChatService>;

/** Private messages between friends. Nobody else can read or write them. */
export function createChatService(
  messages: MessageRepository,
  friends: FriendService,
  notifications: NotificationService,
  events: SocialEvents,
) {
  /** The answer is the same for strangers as for people who do not exist. */
  async function requireFriend(userId: string, otherId: string): Promise<void> {
    if (!(await friends.areFriends(userId, otherId))) {
      throw new HttpError(403, 'You can only chat with your friends');
    }
  }

  return {
    async listConversations(userId: string): Promise<Conversation[]> {
      const { friendIds } = await friends.getViewer(userId);
      const conversations = await messages.findConversations(userId, [...friendIds]);
      return conversations.sort((a, b) => (a.lastMessage.id < b.lastMessage.id ? 1 : -1));
    },

    /** One page of a conversation, the oldest message first. */
    async getMessages(userId: string, otherId: string, before?: string) {
      await requireFriend(userId, otherId);
      const found = await messages.find(userId, otherId, PAGE_SIZE + 1, before);
      return { messages: found.slice(0, PAGE_SIZE).reverse(), hasMore: found.length > PAGE_SIZE };
    },

    async send(userId: string, otherId: string, text: string): Promise<Message> {
      await requireFriend(userId, otherId);
      const message = await messages.create(userId, otherId, text);
      // Comes first, so that someone who reads the message at once also clears this.
      await notifications.notify({ userId: otherId, actorId: userId, kind: 'message', item: null });
      events.emit('message', message);
      return message;
    },

    async markRead(userId: string, otherId: string): Promise<void> {
      await requireFriend(userId, otherId);
      if (await messages.markRead(userId, otherId)) {
        events.emit('messages-read', { userId, otherId });
      }
      await notifications.markRead(userId, { actorId: otherId, kind: 'message' });
    },
  };
}
