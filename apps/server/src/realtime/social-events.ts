import { toNotification } from '../controllers/social.controller.ts';
import { toSummary } from '../controllers/person.ts';
import type { SocialEvents } from '../services/social-events.ts';
import { typingSchema } from '../validation/social.schema.ts';
import {
  type Broadcaster,
  type RealtimeServer,
  type RealtimeSocket,
  toUserRoom,
} from './broadcaster.ts';
import type { Presence } from './presence.ts';

const TYPING_INTERVAL_MS = 1_000;

interface SocialEventOptions {
  broadcaster: Broadcaster;
  io: RealtimeServer;
  presence: Presence;
}

/** Passes on what was saved, and only to the people it is meant for. */
export function forwardSocialEvents(events: SocialEvents, options: SocialEventOptions): void {
  const { broadcaster, io, presence } = options;
  const send = (userId: string) => io.to(toUserRoom(userId));

  events.on('friendship', ({ userIds: [a, b], friends }) => {
    if (friends !== null) {
      presence.changeFriend(a, b, friends);
      presence.changeFriend(b, a, friends);
      // Who they can see may be different now.
      broadcaster.sendOnlinePeople(a);
      broadcaster.sendOnlinePeople(b);
    }
    send(a).emit('friends:changed', { id: b, friends });
    send(b).emit('friends:changed', { id: a, friends });
  });

  events.on('message', (message) => {
    send(message.senderId).emit('message:new', { message });
    send(message.recipientId).emit('message:new', { message });
  });
  events.on('messages-read', ({ userId, otherId }) => {
    send(userId).emit('messages:read', { id: otherId });
  });

  events.on('notification', ({ notification, unread }) => {
    const message = { notification: toNotification(notification), unread };
    send(notification.userId).emit('notification:new', message);
  });
  events.on('notifications-read', ({ userId }) => send(userId).emit('notifications:read'));

  events.on('action', ({ user, action }) => broadcaster.announceAction(user, action));

  events.on('interaction', ({ sender, recipientId, interaction }) => {
    const from = toSummary({ ...sender, location: null });
    const message = { from, to: recipientId, ...interaction };
    send(sender.id).emit('interaction:new', message);
    send(recipientId).emit('interaction:new', message);
  });
}

/** Tells a friend that someone is writing to them. Nothing about it is saved. */
export function registerTypingEvents(
  socket: RealtimeSocket,
  io: RealtimeServer,
  presence: Presence,
) {
  const { userId } = socket.data;
  let lastSentAt = 0;

  socket.on('chat:typing', (input) => {
    const { success, data } = typingSchema.safeParse(input);
    if (!success || Date.now() - lastSentAt < TYPING_INTERVAL_MS) return;
    if (!presence.getViewer(userId).friendIds.has(data.to)) return;
    lastSentAt = Date.now();
    io.to(toUserRoom(data.to)).emit('chat:typing', { id: userId });
  });
}
