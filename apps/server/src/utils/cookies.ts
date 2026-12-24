import type { CookieOptions, Request, Response } from 'express';
import type { SignInAttempt } from '../services/google.service.ts';
import type { StartedSession } from '../services/session.service.ts';

const SIGN_IN_ATTEMPT_LIFETIME_MS = 10 * 60 * 1000;

export type Cookies = ReturnType<typeof createCookies>;

/** Reads and writes the cookies used for signing in. */
export function createCookies(appUrl: string) {
  const secure = appUrl.startsWith('https://');
  const options: CookieOptions = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
  // Browsers only accept this prefix on secure cookies that belong to exactly one host.
  const prefix = secure ? '__Host-' : '';
  const sessionCookie = `${prefix}vibely_session`;
  const attemptCookie = `${prefix}vibely_sign_in`;
  // Holds the account ID, readable by the web app. It lets the app skip the session check
  // when nobody is signed in, and notice when another tab switches accounts. It is not a
  // secret and grants nothing: the API only trusts the session cookie.
  const hintCookie = 'vibely_signed_in';
  const hintOptions: CookieOptions = { ...options, httpOnly: false };

  function read(req: Request, name: string): string | undefined {
    const value: unknown = req.cookies[name];
    return typeof value === 'string' ? value : undefined;
  }

  return {
    readSession: (req: Request) => read(req, sessionCookie),

    setSession(res: Response, { token, userId, expiresAt }: StartedSession) {
      res.cookie(sessionCookie, token, { ...options, expires: expiresAt });
      res.cookie(hintCookie, userId, { ...hintOptions, expires: expiresAt });
    },

    clearSession(res: Response) {
      res.clearCookie(sessionCookie, options);
      res.clearCookie(hintCookie, hintOptions);
    },

    readAttempt(req: Request): SignInAttempt | undefined {
      const [state, nonce, codeVerifier] = read(req, attemptCookie)?.split('.') ?? [];
      return state && nonce && codeVerifier ? { state, nonce, codeVerifier } : undefined;
    },

    setAttempt(res: Response, { state, nonce, codeVerifier }: SignInAttempt) {
      res.cookie(attemptCookie, [state, nonce, codeVerifier].join('.'), {
        ...options,
        maxAge: SIGN_IN_ATTEMPT_LIFETIME_MS,
      });
    },

    clearAttempt(res: Response) {
      res.clearCookie(attemptCookie, options);
    },
  };
}
