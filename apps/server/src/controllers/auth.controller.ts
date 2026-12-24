import type { Request, Response } from 'express';
import { getCurrentUser } from '../middleware/require-auth.ts';
import type { GoogleAuth } from '../services/google.service.ts';
import type { SessionService } from '../services/session.service.ts';
import { SignInError, type SignInFailure } from '../services/sign-in-error.ts';
import type { UserService } from '../services/user.service.ts';
import type { Cookies } from '../utils/cookies.ts';
import { DatabaseUnavailableError } from '../utils/http-error.ts';
import { createToken, isSameSecret } from '../utils/tokens.ts';
import { toAccount } from './account.ts';

interface AuthControllerOptions {
  appUrl: string;
  cookies: Cookies;
  google: GoogleAuth | null;
  isDatabaseReady: () => boolean;
  sessions: SessionService;
  users: UserService;
}

function getFailure(error: unknown): SignInFailure {
  if (error instanceof SignInError) return error.reason;
  return error instanceof DatabaseUnavailableError ? 'unavailable' : 'failed';
}

export function createAuthController(options: AuthControllerOptions) {
  const { appUrl, cookies, google, isDatabaseReady, sessions, users } = options;

  // Signing in happens through full page visits, so problems are explained on a page
  // instead of being returned as JSON.
  function redirectToSignIn(res: Response, reason: SignInFailure): void {
    res.redirect(`${appUrl}/sign-in?error=${reason}`);
  }

  async function completeSignIn(req: Request, res: Response): Promise<void> {
    const attempt = cookies.readAttempt(req);
    // Each attempt can be used once.
    cookies.clearAttempt(res);

    const { code, error, state } = req.query;
    if (!attempt || typeof state !== 'string' || !isSameSecret(state, attempt.state)) {
      throw new SignInError('expired', 'The response does not match a sign-in attempt');
    }
    if (error === 'access_denied') {
      throw new SignInError('cancelled', 'The person cancelled signing in');
    }
    if (error || typeof code !== 'string') {
      throw new SignInError('failed', 'Google did not return an authorization code');
    }
    if (!google || !isDatabaseReady()) {
      throw new SignInError('unavailable', 'Google sign-in or the database is not available');
    }

    const user = await users.signInWithGoogle(await google.getProfile(code, attempt));

    // Always issue a new session, so one that existed before signing in is never reused.
    const previousToken = cookies.readSession(req);
    if (previousToken) await sessions.end(previousToken);
    cookies.setSession(res, await sessions.start(user.id));
  }

  return {
    startGoogle(_req: Request, res: Response): void {
      if (!google || !isDatabaseReady()) {
        redirectToSignIn(res, 'unavailable');
        return;
      }
      const attempt = { state: createToken(), nonce: createToken(), codeVerifier: createToken() };
      cookies.setAttempt(res, attempt);
      res.redirect(google.getAuthorizationUrl(attempt));
    },

    async finishGoogle(req: Request, res: Response): Promise<void> {
      try {
        await completeSignIn(req, res);
      } catch (error) {
        const reason = getFailure(error);
        if (reason !== 'cancelled') {
          // The full error can contain the client secret, so only log its message.
          console.error('Google sign-in failed:', error instanceof Error ? error.message : reason);
        }
        redirectToSignIn(res, reason);
        return;
      }
      res.redirect(`${appUrl}/dashboard`);
    },

    tooManyAttempts(_req: Request, res: Response): void {
      redirectToSignIn(res, 'too-many-attempts');
    },

    getMe(_req: Request, res: Response): void {
      res.json({ status: 'ok', data: { user: toAccount(getCurrentUser(res)) } });
    },

    async logout(req: Request, res: Response): Promise<void> {
      const token = cookies.readSession(req);
      if (token) await sessions.end(token);
      cookies.clearSession(res);
      res.json({ status: 'ok', message: 'Signed out' });
    },
  };
}
