import type { PeopleRepository } from '../repositories/people.repository.ts';
import type {
  NotificationFilter,
  NotificationRepository,
} from '../repositories/notification.repository.ts';
import type { NotificationInput, NotificationWithActor } from '../types/social.ts';
import type { SocialEvents } from './social-events.ts';

const LIST_LIMIT = 50;

export type NotificationService = ReturnType<typeof createNotificationService>;

export function createNotificationService(
  notifications: NotificationRepository,
  people: PeopleRepository,
  events: SocialEvents,
) {
  return {
    async notify(input: NotificationInput): Promise<void> {
      const notification = await notifications.add(input);
      const [unread, [actor]] = await Promise.all([
        notifications.countUnread(input.userId),
        people.findContacts([input.actorId]),
      ]);
      if (!actor) return;
      events.emit('notification', { notification: { ...notification, actor }, unread });
    },

    async list(
      userId: string,
    ): Promise<{ notifications: NotificationWithActor[]; unread: number }> {
      const [found, unread] = await Promise.all([
        notifications.find(userId, LIST_LIMIT),
        notifications.countUnread(userId),
      ]);
      const ids = [...new Set(found.map(({ actorId }) => actorId))];
      const actors = new Map((await people.findContacts(ids)).map((actor) => [actor.id, actor]));
      return {
        notifications: found.flatMap((notification) => {
          const actor = actors.get(notification.actorId);
          return actor ? { ...notification, actor } : [];
        }),
        unread,
      };
    },

    async markRead(userId: string, filter?: NotificationFilter): Promise<void> {
      if (await notifications.markRead(userId, filter)) {
        events.emit('notifications-read', { userId });
      }
    },
  };
}
