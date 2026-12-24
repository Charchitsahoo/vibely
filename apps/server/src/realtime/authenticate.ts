import type { Request } from 'express';
import type { SessionService } from '../services/session.service.ts';
import type { Cookies } from '../utils/cookies.ts';
import type { RealtimeSocket } from './broadcaster.ts';
import type { RefusalCode } from './events.ts';

const ATTEMPT_WINDOW_MS = 60_000;
const ATTEMPT_LIMIT = 120;
const CONNECTION_LIMIT = 20;

interface AuthenticationOptions {
  cookies: Cookies;
  countConnections: (userId: string) => number;
  isDatabaseReady: () => boolean;
  sessions: SessionService;
  trustedProxies: number;
}

function refuse(code: RefusalCode, message: string): Error {
  return Object.assign(new Error(message), { data: { code } });
}

/** Counts connection attempts per network address, because each one uses the database. */
function createAttemptLimit(trustedProxies: number) {
  const attempts = new Map<string, number>();
  let windowEndsAt = 0;

  return (request: Request): boolean => {
    if (Date.now() > windowEndsAt) {
      attempts.clear();
      windowEndsAt = Date.now() + ATTEMPT_WINDOW_MS;
    }
    // Each proxy adds the address it received the request from. Anything before the
    // trusted ones could have been made up by the client.
    const forwarded = request.headers['x-forwarded-for']?.toString().split(',') ?? [];
    const address =
      (trustedProxies > 0 && forwarded.at(-trustedProxies)?.trim()) ||
      request.socket.remoteAddress ||
      '';
    const count = (attempts.get(address) ?? 0) + 1;
    attempts.set(address, count);
    return count <= ATTEMPT_LIMIT;
  };
}

/**
 * Accepts connections that carry the session cookie of someone who is signed in. The
 * account always comes from that session, and never from anything the client says.
 */
export function createAuthentication(options: AuthenticationOptions) {
  const { cookies, countConnections, isDatabaseReady, sessions, trustedProxies } = options;
  const isAllowedAttempt = createAttemptLimit(trustedProxies);

  return async (socket: RealtimeSocket, next: (error?: Error) => void): Promise<void> => {
    const request = socket.request as Request;
    const token = cookies.readSession(request);
    if (!token) return next(refuse('unauthorized', 'Sign in to continue'));
    if (!isAllowedAttempt(request)) return next(refuse('too-many', 'Too many connections'));
    if (!isDatabaseReady()) return next(refuse('unavailable', 'Temporarily unavailable'));

    try {
      const session = await sessions.findSession(token);
      if (!session) return next(refuse('unauthorized', 'Sign in to continue'));
      const { id: sessionId, user, expiresAt } = session;
      if (countConnections(user.id) >= CONNECTION_LIMIT) {
        return next(refuse('too-many', 'Too many connections'));
      }
      socket.data = { userId: user.id, sessionId, expiresAt: expiresAt.getTime() };
      next();
    } catch {
      next(refuse('unavailable', 'Temporarily unavailable'));
    }
  };
}
