import { rateLimit } from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { HttpError } from '../utils/http-error.ts';
import { getCurrentUser } from './require-auth.ts';

const MINUTE_MS = 60_000;

const headers = { standardHeaders: 'draft-8', legacyHeaders: false } as const;

const refuse: RequestHandler = (_req, _res, next) => {
  next(new HttpError(429, 'Too many requests. Please wait a minute and try again.'));
};

/** Signing in takes two requests. The limit leaves room for people sharing one network. */
export function createSignInLimit(onLimitReached: RequestHandler): RequestHandler {
  return rateLimit({
    ...headers,
    windowMs: 10 * MINUTE_MS,
    limit: 60,
    handler: (req, res, next) => onLimitReached(req, res, next),
  });
}

/** Counted per network address. Exploring the map takes a request every now and then. */
export function createAccountLimit(): RequestHandler {
  return rateLimit({ ...headers, windowMs: MINUTE_MS, limit: 300, handler: refuse });
}

/** Requests per minute, counted per person, so it has to run after requireAuth. */
export function createPersonalLimit(limit: number): RequestHandler {
  return rateLimit({
    ...headers,
    windowMs: MINUTE_MS,
    limit,
    keyGenerator: (_req, res) => getCurrentUser(res).id,
    handler: refuse,
  });
}
