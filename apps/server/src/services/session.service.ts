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

export type SessionService = ReturnType<typeof createSessionService>;

export function createSessionService(sessions: SessionRepository, users: UserRepository) {
  return {
    async start(userId: string): Promise<StartedSession> {
      const token = createToken();
      const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
      await sessions.create({ id: toSessionId(token), userId, expiresAt });
      return { token, userId, expiresAt };
    },

    /** Returns the person a session token belongs to, or null if it is not valid. */
    async findUser(token: string): Promise<User | null> {
      const session = await sessions.findById(toSessionId(token));
      // Expired sessions are removed in the background, up to a minute late.
      if (!session || session.expiresAt.getTime() <= Date.now()) return null;
      return users.findById(session.userId);
    },

    async end(token: string): Promise<void> {
      await sessions.delete(toSessionId(token));
    },
  };
}
