import { randomBytes } from 'node:crypto';
import type { FriendRepository } from '../repositories/friend.repository.ts';
import type { MessageRepository } from '../repositories/message.repository.ts';
import type { NotificationRepository } from '../repositories/notification.repository.ts';
import type { PeopleRepository } from '../repositories/people.repository.ts';
import { DuplicateError } from '../repositories/run-query.ts';
import type { Session, SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import { canSee } from '../services/visibility.ts';
import {
  type Friendship,
  getPair,
  type Message,
  type Notification,
  type Viewer,
} from '../types/social.ts';
import type { Person, User } from '../types/user.ts';
import { escapeForRegExp } from '../utils/text.ts';
import { getDistanceKm } from './distance.ts';

const UNIQUE_FIELDS = ['googleId', 'email', 'username'] as const;

function toPerson(user: User): Person {
  const { id, username, displayName, avatar, bio, locationSharing } = user;
  const location = locationSharing ? structuredClone(user.location) : null;
  return { id, username, displayName, avatar, bio, location };
}

/** Stand-ins for the MongoDB repositories that keep everything in memory. */
export function createMemoryRepositories() {
  const users = new Map<string, User>();
  const sessions = new Map<string, Session>();

  function assertUnique(candidate: User): void {
    for (const field of UNIQUE_FIELDS) {
      for (const user of users.values()) {
        if (user.id !== candidate.id && user[field] === candidate[field]) {
          throw new DuplicateError(field);
        }
      }
    }
  }

  function change(id: string, changes: Partial<User>): User | null {
    const current = users.get(id);
    if (!current) return null;
    const user = { ...current, ...changes, updatedAt: new Date() };
    assertUnique(user);
    users.set(id, user);
    return structuredClone(user);
  }

  const userRepository: UserRepository = {
    findById: async (id) => structuredClone(users.get(id) ?? null),

    findByGoogleId: async (googleId) =>
      structuredClone([...users.values()].find((user) => user.googleId === googleId) ?? null),

    async create(input) {
      const now = new Date();
      const user: User = {
        ...input,
        id: randomBytes(12).toString('hex'),
        bio: '',
        status: 'offline',
        locationSharing: false,
        visibility: 'friends',
        location: null,
        createdAt: now,
        updatedAt: now,
      };
      assertUnique(user);
      users.set(user.id, user);
      return structuredClone(user);
    },

    update: async (id, changes) => change(id, changes),

    updateSharing: async (id, changes) =>
      change(id, { ...changes, ...(changes.locationSharing === false && { location: null }) }),

    async saveLocation(id, spot) {
      if (!users.get(id)?.locationSharing) return null;
      return change(id, { location: { ...spot, updatedAt: new Date() } });
    },
  };

  function getVisibleUsers(viewer: Viewer): User[] {
    return [...users.values()].filter((user) => canSee(viewer, user));
  }

  const peopleRepository: PeopleRepository = {
    async findById(viewer, id) {
      const user = getVisibleUsers(viewer).find((candidate) => candidate.id === id);
      return user ? toPerson(user) : null;
    },

    async findByIds(viewer, ids) {
      return ids.flatMap((id) => {
        const user = users.get(id);
        if (!user) return [];
        return canSee(viewer, user) ? toPerson(user) : { ...toPerson(user), location: null };
      });
    },

    async findContacts(ids) {
      return ids.flatMap((id) => {
        const user = users.get(id);
        return user ? { ...toPerson(user), location: null } : [];
      });
    },

    async findOnMap(viewer, { area, updatedAfter }, limit) {
      const getTime = (person: Person) => person.location?.updatedAt.getTime() ?? 0;
      return getVisibleUsers(viewer)
        .map(toPerson)
        .filter(({ location }) => {
          if (!location) return false;
          if (updatedAfter && location.updatedAt < updatedAfter) return false;
          return !area || getDistanceKm(area, location) <= area.radiusKm;
        })
        .sort((a, b) => getTime(b) - getTime(a))
        .slice(0, limit);
    },

    async search(viewer, text, limit) {
      const start = escapeForRegExp(text);
      const username = new RegExp(`^${start}`, 'iu');
      const word = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${start}`, 'iu');
      const find = (field: 'username' | 'displayName', pattern: RegExp) =>
        getVisibleUsers(viewer)
          .filter((user) => pattern.test(user[field]))
          .sort((a, b) => (a[field] < b[field] ? -1 : 1));
      const found = new Set([...find('username', username), ...find('displayName', word)]);
      return [...found].slice(0, limit).map(toPerson);
    },

    async findNewest(viewer, limit) {
      return getVisibleUsers(viewer).reverse().slice(0, limit).map(toPerson);
    },
  };

  const sessionRepository: SessionRepository = {
    async create(session) {
      sessions.set(session.id, session);
    },
    findById: async (id) => sessions.get(id) ?? null,
    async delete(id) {
      sessions.delete(id);
    },
  };

  const friendships = new Map<string, Friendship>();
  const messages: Array<Message & { read: boolean }> = [];
  const notifications: Notification[] = [];
  /** Grows with every call, like the IDs of MongoDB. */
  let lastId = 0;
  const createId = () => (++lastId).toString(16).padStart(24, '0');

  const friendRepository: FriendRepository = {
    find: async (a, b) => structuredClone(friendships.get(getPair(a, b)) ?? null),

    async findAll(userId) {
      return [...friendships.values()]
        .filter(({ requesterId, recipientId }) => [requesterId, recipientId].includes(userId))
        .filter(({ status }) => status !== 'declined')
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    },

    async findFriendIds(userId) {
      return (await friendRepository.findAll(userId))
        .filter(({ status }) => status === 'accepted')
        .map((friend) => (friend.requesterId === userId ? friend.recipientId : friend.requesterId));
    },

    async request(requesterId, recipientId) {
      const pair = getPair(requesterId, recipientId);
      if (friendships.has(pair)) throw new DuplicateError('pair');
      const updatedAt = new Date();
      friendships.set(pair, { requesterId, recipientId, status: 'pending', updatedAt });
    },

    async answer(recipientId, requesterId, status) {
      const friendship = friendships.get(getPair(recipientId, requesterId));
      if (friendship?.recipientId !== recipientId || friendship.status !== 'pending') return false;
      Object.assign(friendship, { status, updatedAt: new Date() });
      return true;
    },

    async delete(a, b, status) {
      const pair = getPair(a, b);
      return friendships.get(pair)?.status === status && friendships.delete(pair);
    },
  };

  const messageRepository: MessageRepository = {
    async create(senderId, recipientId, text) {
      const message = { id: createId(), senderId, recipientId, text, sentAt: new Date() };
      messages.push({ ...message, read: false });
      return message;
    },

    async find(a, b, limit, before) {
      return messages
        .filter(({ senderId, recipientId }) => getPair(senderId, recipientId) === getPair(a, b))
        .filter(({ id }) => !before || id < before)
        .reverse()
        .slice(0, limit)
        .map(({ id, senderId, recipientId, text, sentAt }) => {
          return { id, senderId, recipientId, text, sentAt };
        });
    },

    async findConversations(userId, otherIds) {
      const found = await Promise.all(
        otherIds.map(async (otherId) => {
          const [lastMessage] = await messageRepository.find(userId, otherId, 1);
          const unread = messages.filter(
            ({ senderId, recipientId, read }) =>
              senderId === otherId && recipientId === userId && !read,
          ).length;
          return lastMessage ? { userId: otherId, lastMessage, unread } : [];
        }),
      );
      return found.flat();
    },

    async markRead(userId, otherId) {
      const unread = messages.filter(
        ({ senderId, recipientId, read }) =>
          senderId === otherId && recipientId === userId && !read,
      );
      for (const message of unread) message.read = true;
      return unread.length > 0;
    },
  };

  const notificationRepository: NotificationRepository = {
    async add(input) {
      const index = notifications.findIndex(
        ({ userId, actorId, kind, item, read }) =>
          !read &&
          userId === input.userId &&
          actorId === input.actorId &&
          kind === input.kind &&
          item === input.item,
      );
      const [existing] = index < 0 ? [] : notifications.splice(index, 1);
      const { id = createId(), count = 0 } = existing ?? {};
      const createdAt = new Date();
      const notification = { ...input, id, count: count + 1, read: false, createdAt };
      notifications.push(notification);
      return { ...notification };
    },

    async find(userId, limit) {
      return notifications
        .filter((notification) => notification.userId === userId)
        .reverse()
        .slice(0, limit)
        .map((notification) => ({ ...notification }));
    },

    countUnread: async (userId) =>
      notifications.filter((notification) => notification.userId === userId && !notification.read)
        .length,

    async markRead(userId, filter = {}) {
      const matches = notifications.filter(
        (notification) =>
          notification.userId === userId &&
          !notification.read &&
          (!filter.id || filter.id === notification.id) &&
          (!filter.actorId || filter.actorId === notification.actorId) &&
          (!filter.kind || filter.kind === notification.kind),
      );
      for (const notification of matches) notification.read = true;
      return matches.length > 0;
    },
  };

  return {
    friendRepository,
    messageRepository,
    notificationRepository,
    peopleRepository,
    userRepository,
    sessionRepository,
    users,
    sessions,
    messages,
  };
}
