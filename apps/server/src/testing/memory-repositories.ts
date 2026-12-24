import { randomBytes } from 'node:crypto';
import { DuplicateError } from '../repositories/run-query.ts';
import type { Session, SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import type { User } from '../types/user.ts';

const UNIQUE_FIELDS = ['googleId', 'email', 'username'] as const;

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
        createdAt: now,
        updatedAt: now,
      };
      assertUnique(user);
      users.set(user.id, user);
      return structuredClone(user);
    },

    async update(id, changes) {
      const current = users.get(id);
      if (!current) return null;
      const user = { ...current, ...changes, updatedAt: new Date() };
      assertUnique(user);
      users.set(id, user);
      return structuredClone(user);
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

  return { userRepository, sessionRepository, users, sessions };
}
