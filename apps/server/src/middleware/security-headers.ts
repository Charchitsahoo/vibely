import type { RequestHandler } from 'express';

const HSTS_SECONDS = 365 * 24 * 60 * 60;

/** The API only sends data, so browsers never have to run, frame or guess any of it. */
export function createSecurityHeaders(appUrl: string): RequestHandler {
  const headers: Record<string, string> = {
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    ...(appUrl.startsWith('https:') && {
      'Strict-Transport-Security': `max-age=${HSTS_SECONDS}`,
    }),
  };
  return (_req, res, next) => {
    res.set(headers);
    next();
  };
}
