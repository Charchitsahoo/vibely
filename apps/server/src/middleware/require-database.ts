import type { RequestHandler } from 'express';
import { DatabaseUnavailableError } from '../utils/http-error.ts';

/** Answers with a clear 503 while the database is not connected. */
export function createRequireDatabase(isDatabaseReady: () => boolean): RequestHandler {
  return (_req, _res, next) => {
    if (!isDatabaseReady()) throw new DatabaseUnavailableError();
    next();
  };
}
