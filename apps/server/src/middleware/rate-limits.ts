import { rateLimit } from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { HttpError } from '../utils/http-error.ts';

const MINUTE_MS = 60_000;

const headers = { standardHeaders: 'draft-8', legacyHeaders: false } as const;

/** Signing in takes two requests. The limit leaves room for people sharing one network. */
export function createSignInLimit(onLimitReached: RequestHandler): RequestHandler {
  return rateLimit({
    ...headers,
    windowMs: 10 * MINUTE_MS,
    limit: 60,
    handler: (req, res, next) => onLimitReached(req, res, next),
  });
}

export function createAccountLimit(): RequestHandler {
  return rateLimit({
    ...headers,
    windowMs: MINUTE_MS,
    limit: 120,
    handler: (_req, _res, next) => {
      next(new HttpError(429, 'Too many requests. Please wait a minute and try again.'));
    },
  });
}
