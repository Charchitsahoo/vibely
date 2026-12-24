import type { FriendRepository } from '../repositories/friend.repository.ts';
import type { PeopleRepository } from '../repositories/people.repository.ts';
import { DuplicateError } from '../repositories/run-query.ts';
import type { Viewer } from '../types/social.ts';
import type { Person } from '../types/user.ts';
import { HttpError } from '../utils/http-error.ts';
import type { NotificationService } from './notification.service.ts';
import type { SocialEvents } from './social-events.ts';

/** How long someone who declined a request is left in peace. */
const DECLINED_FOR_MS = 7 * 24 * 60 * 60 * 1000;

export interface FriendLists {
  friends: Person[];
  incoming: Person[];
  outgoing: Person[];
}

export type FriendService = ReturnType<typeof createFriendService>;

export function createFriendService(
  friendships: FriendRepository,
  people: PeopleRepository,
  notifications: NotificationService,
  events: SocialEvents,
) {
  const noRequest = () => new HttpError(404, 'This request is no longer open');

  async function getViewer(id: string): Promise<Viewer> {
    return { id, friendIds: new Set(await friendships.findFriendIds(id)) };
  }

  async function accept(userId: string, requesterId: string): Promise<void> {
    if (!(await friendships.answer(userId, requesterId, 'accepted'))) throw noRequest();
    events.emit('friendship', { userIds: [userId, requesterId], friends: true });
    await notifications.markRead(userId, { actorId: requesterId, kind: 'friend-request' });
    await notifications.notify({
      userId: requesterId,
      actorId: userId,
      kind: 'friend-accepted',
      item: null,
    });
  }

  return {
    getViewer,

    async areFriends(a: string, b: string): Promise<boolean> {
      return (await friendships.find(a, b))?.status === 'accepted';
    },

    async list(userId: string): Promise<FriendLists> {
      const found = await friendships.findAll(userId);
      const getOther = ({ requesterId, recipientId }: (typeof found)[number]) =>
        requesterId === userId ? recipientId : requesterId;
      const friendIds = found.filter(({ status }) => status === 'accepted').map(getOther);
      const viewer = { id: userId, friendIds: new Set(friendIds) };
      const everyone = await people.findByIds(viewer, found.map(getOther));
      const byId = new Map(everyone.map((person) => [person.id, person]));

      const lists: FriendLists = { friends: [], incoming: [], outgoing: [] };
      for (const friendship of found) {
        const person = byId.get(getOther(friendship));
        if (!person) continue;
        if (friendship.status === 'accepted') lists.friends.push(person);
        else if (friendship.recipientId === userId) lists.incoming.push(person);
        else lists.outgoing.push(person);
      }
      return lists;
    },

    /** Asks someone to become friends, or accepts if they have asked already. */
    async request(userId: string, otherId: string): Promise<void> {
      if (userId === otherId) throw new HttpError(400, "You can't add yourself");

      const existing = await friendships.find(userId, otherId);
      if (existing?.status === 'accepted') return;
      if (existing?.status === 'pending') {
        if (existing.recipientId === userId) await accept(userId, otherId);
        return;
      }
      if (existing) {
        const isRecent = Date.now() - existing.updatedAt.getTime() < DECLINED_FOR_MS;
        // Whoever declined can still change their mind.
        if (existing.requesterId === userId && isRecent) {
          throw new HttpError(409, "You can't send this person a request right now");
        }
      }
      // Hidden people cannot be asked, and look the same as people who do not exist.
      if (!(await people.findById(await getViewer(userId), otherId))) {
        throw new HttpError(404, "This person can't be found");
      }

      if (existing) await friendships.delete(userId, otherId, 'declined');
      try {
        await friendships.request(userId, otherId);
      } catch (error) {
        // Both can ask at the same moment, or one of them twice.
        if (error instanceof DuplicateError) {
          throw new HttpError(409, 'Something changed in the meantime. Try again.');
        }
        throw error;
      }
      events.emit('friendship', { userIds: [userId, otherId], friends: null });
      await notifications.notify({
        userId: otherId,
        actorId: userId,
        kind: 'friend-request',
        item: null,
      });
    },

    accept,

    /** Declines a request from someone, or takes back one that was sent to them. */
    async dismiss(userId: string, otherId: string): Promise<void> {
      const request = await friendships.find(userId, otherId);
      if (request?.status !== 'pending') throw noRequest();
      const isIncoming = request.recipientId === userId;
      const isDone = isIncoming
        ? await friendships.answer(userId, otherId, 'declined')
        : await friendships.delete(userId, otherId, 'pending');
      if (!isDone) throw noRequest();
      events.emit('friendship', { userIds: [userId, otherId], friends: null });
      const [recipient, requester] = isIncoming ? [userId, otherId] : [otherId, userId];
      await notifications.markRead(recipient, { actorId: requester, kind: 'friend-request' });
    },

    async remove(userId: string, friendId: string): Promise<void> {
      if (!(await friendships.delete(userId, friendId, 'accepted'))) {
        throw new HttpError(404, 'This person is not your friend');
      }
      events.emit('friendship', { userIds: [userId, friendId], friends: false });
    },
  };
}
