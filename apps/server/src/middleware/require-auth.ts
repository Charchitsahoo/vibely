import type { RequestHandler, Response } from 'express';
import type { SessionService } from '../services/session.service.ts';
import type { User } from '../types/user.ts';
import type { Cookies } from '../utils/cookies.ts';
import { HttpError } from '../utils/http-error.ts';

/** Rejects requests without a valid session and remembers who is signed in. */
export function createRequireAuth(sessions: SessionService, cookies: Cookies): RequestHandler {
  return async (req, res, next) => {
    const token = cookies.readSession(req);
    const user = token ? await sessions.findUser(token) : null;
    if (!user) {
      cookies.clearSession(res);
      throw new HttpError(401, 'Sign in to continue');
    }
    res.locals.user = user;
    next();
  };
}

/** The signed-in person. Only available on routes that use the middleware above. */
export function getCurrentUser(res: Response): User {
  return res.locals.user as User;
}
