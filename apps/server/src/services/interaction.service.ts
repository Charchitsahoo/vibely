import type { PeopleRepository } from '../repositories/people.repository.ts';
import type { AvatarAction, Interaction } from '../types/social.ts';
import type { User } from '../types/user.ts';
import { HttpError } from '../utils/http-error.ts';
import type { FriendService } from './friend.service.ts';
import type { NotificationService } from './notification.service.ts';
import type { SocialEvents } from './social-events.ts';

export type InteractionService = ReturnType<typeof createInteractionService>;

/** Playful things people do on the map. Only gifts and reactions leave a notification. */
export function createInteractionService(
  people: PeopleRepository,
  friends: FriendService,
  notifications: NotificationService,
  events: SocialEvents,
) {
  return {
    /** Lets someone's own avatar do something, for everyone who can see them. */
    act(user: User, action: AvatarAction): void {
      events.emit('action', { user, action });
    },

    /** Sends a reaction or a gift to a friend, or to someone the sender can see. */
    async send(sender: User, recipientId: string, interaction: Interaction): Promise<void> {
      if (sender.id === recipientId) throw new HttpError(400, "You can't send this to yourself");
      const viewer = await friends.getViewer(sender.id);
      if (!viewer.friendIds.has(recipientId) && !(await people.findById(viewer, recipientId))) {
        throw new HttpError(404, "This person can't be found");
      }
      events.emit('interaction', { sender, recipientId, interaction });
      await notifications.notify({ userId: recipientId, actorId: sender.id, ...interaction });
    },
  };
}
