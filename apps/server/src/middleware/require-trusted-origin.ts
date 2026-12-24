import type { RequestHandler } from 'express';
import { HttpError } from '../utils/http-error.ts';

const READ_ONLY_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protects against cross-site request forgery. Browsers add an Origin header to every
 * request that can change data, and other websites cannot fake it. Together with the
 * SameSite cookies this stops them from acting on behalf of someone who is signed in.
 */
export function createRequireTrustedOrigin(appUrl: string): RequestHandler {
  return (req, _res, next) => {
    if (!READ_ONLY_METHODS.has(req.method) && req.get('origin') !== appUrl) {
      throw new HttpError(403, 'This request did not come from Vibely');
    }
    next();
  };
}
