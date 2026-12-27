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
  /**
   * What a notification is about has already happened. Reporting a failure here would make
   * people repeat it, for example send the same message twice.
   */
  async function attempt(task: () => Promise<void>): Promise<void> {
    try {
      await task();
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error';
      console.error('Unable to update notifications:', reason);
    }
  }

  async function markRead(userId: string, filter?: NotificationFilter): Promise<void> {
    if (await notifications.markRead(userId, filter)) {
      events.emit('notifications-read', { userId });
    }
  }

  return {
    notify: (input: NotificationInput): Promise<void> =>
      attempt(async () => {
        const notification = await notifications.add(input);
        const [unread, [actor]] = await Promise.all([
          notifications.countUnread(input.userId),
          people.findContacts([input.actorId]),
        ]);
        if (!actor) return;
        events.emit('notification', { notification: { ...notification, actor }, unread });
      }),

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

    markRead,

    /** Clears what someone has just dealt with elsewhere. */
    settle: (userId: string, filter: NotificationFilter): Promise<void> =>
      attempt(() => markRead(userId, filter)),
  };
}
