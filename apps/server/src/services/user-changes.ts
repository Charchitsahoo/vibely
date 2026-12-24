import { EventEmitter } from 'node:events';
import type { UserRepository } from '../repositories/user.repository.ts';
import type { User } from '../types/user.ts';
import { HttpError } from '../utils/http-error.ts';

export interface UserChange {
  before: User;
  after: User;
}

export type UserChanges = ReturnType<typeof createUserChanges>;

/**
 * Applies changes to accounts and tells the rest of the server about them. Changes to the
 * same account run one after another, so they are announced in the order they were saved.
 */
export function createUserChanges(users: UserRepository) {
  const events = new EventEmitter<{ changed: [UserChange] }>();
  const queues = new Map<string, Promise<unknown>>();

  function inOrder<T>(userId: string, task: () => Promise<T>): Promise<T> {
    const result = (queues.get(userId) ?? Promise.resolve()).then(task);
    const settled = result
      .catch(() => undefined)
      .then(() => {
        if (queues.get(userId) === settled) queues.delete(userId);
      });
    queues.set(userId, settled);
    return result;
  }

  return {
    onChange(listener: (change: UserChange) => void): void {
      events.on('changed', listener);
    },

    /** Return the account as it was to leave everything as it is. */
    apply: (userId: string, change: (before: User) => Promise<User>): Promise<User> =>
      inOrder(userId, async () => {
        const before = await users.findById(userId);
        if (!before) throw new HttpError(404, 'This account no longer exists');
        const after = await change(before);
        if (after !== before) events.emit('changed', { before, after });
        return after;
      }),
  };
}
