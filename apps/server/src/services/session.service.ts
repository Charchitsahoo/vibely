import { EventEmitter } from 'node:events';
import type { SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import type { User } from '../types/user.ts';
import { createToken, sha256 } from '../utils/tokens.ts';

const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

/** Only the hash is stored, so a leaked database does not contain usable sessions. */
function toSessionId(token: string): string {
  return sha256(token).toString('hex');
}

export interface StartedSession {
  /** The secret that goes into the session cookie. */
  token: string;
  userId: string;
  expiresAt: Date;
}

export interface ActiveSession {
  /** Hash of the token, which is safe to keep in memory. */
  id: string;
  user: User;
  expiresAt: Date;
}

export type SessionService = ReturnType<typeof createSessionService>;

export function createSessionService(sessions: SessionRepository, users: UserRepository) {
  const events = new EventEmitter<{ ended: [string] }>();

  /** Returns the session a token belongs to, or null if it is not valid. */
  async function findSession(token: string): Promise<ActiveSession | null> {
    const id = toSessionId(token);
    const session = await sessions.findById(id);
    // Expired sessions are removed in the background, up to a minute late.
    if (!session || session.expiresAt.getTime() <= Date.now()) return null;
    const user = await users.findById(session.userId);
    return user && { id, user, expiresAt: session.expiresAt };
  }

  return {
    async start(userId: string): Promise<StartedSession> {
      const token = createToken();
      const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
      await sessions.create({ id: toSessionId(token), userId, expiresAt });
      return { token, userId, expiresAt };
    },

    findSession,

    async findUser(token: string): Promise<User | null> {
      return (await findSession(token))?.user ?? null;
    },

    async end(token: string): Promise<void> {
      const id = toSessionId(token);
      await sessions.delete(id);
      events.emit('ended', id);
    },

    /** Calls the listener with the ID of each session that is ended by signing out. */
    onEnd(listener: (sessionId: string) => void): void {
      events.on('ended', listener);
    },
  };
}
