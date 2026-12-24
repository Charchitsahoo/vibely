import { randomBytes } from 'node:crypto';
import type { PeopleRepository } from '../repositories/people.repository.ts';
import { DuplicateError } from '../repositories/run-query.ts';
import type { Session, SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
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

  function getPublicUsers(): User[] {
    return [...users.values()].filter((user) => user.visibility === 'public');
  }

  function getVisibleUsers(viewerId: string): User[] {
    return getPublicUsers().filter((user) => user.id !== viewerId);
  }

  const peopleRepository: PeopleRepository = {
    async findById(_viewerId, id) {
      const user = getPublicUsers().find((candidate) => candidate.id === id);
      return user ? toPerson(user) : null;
    },

    async findOnMap(viewerId, { area, updatedAfter }, limit) {
      const getTime = (person: Person) => person.location?.updatedAt.getTime() ?? 0;
      return getVisibleUsers(viewerId)
        .map(toPerson)
        .filter(({ location }) => {
          if (!location) return false;
          if (updatedAfter && location.updatedAt < updatedAfter) return false;
          return !area || getDistanceKm(area, location) <= area.radiusKm;
        })
        .sort((a, b) => getTime(b) - getTime(a))
        .slice(0, limit);
    },

    async search(viewerId, text, limit) {
      const start = escapeForRegExp(text);
      const username = new RegExp(`^${start}`, 'iu');
      const word = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${start}`, 'iu');
      const find = (field: 'username' | 'displayName', pattern: RegExp) =>
        getVisibleUsers(viewerId)
          .filter((user) => pattern.test(user[field]))
          .sort((a, b) => (a[field] < b[field] ? -1 : 1));
      const found = new Set([...find('username', username), ...find('displayName', word)]);
      return [...found].slice(0, limit).map(toPerson);
    },

    async findNewest(viewerId, limit) {
      return getVisibleUsers(viewerId).reverse().slice(0, limit).map(toPerson);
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

  return { peopleRepository, userRepository, sessionRepository, users, sessions };
}
