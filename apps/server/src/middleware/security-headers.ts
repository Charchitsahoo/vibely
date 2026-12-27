import type { RequestHandler } from 'express';

const HSTS_SECONDS = 365 * 24 * 60 * 60;

export function createSecurityHeaders(appUrl: string): RequestHandler {
  const headers: Record<string, string> = {
    // The built web app contains the rest of its own policy.
    'Content-Security-Policy': "frame-ancestors 'none'",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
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

/** The API only sends data, so browsers never have to run, frame or guess any of it. */
export const apiSecurityHeaders: RequestHandler = (_req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.set('Referrer-Policy', 'no-referrer');
  next();
};
