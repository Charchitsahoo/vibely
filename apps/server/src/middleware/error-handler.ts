import type { ErrorRequestHandler } from 'express';
import { HttpError } from '../utils/http-error.ts';

// Covers HttpError as well as errors raised by Express middleware such as the
// JSON body parser, which carry their own 4xx status.
function getClientErrorStatus(error: unknown): number | undefined {
  if (!(error instanceof Error) || !('status' in error)) return undefined;

  const { status } = error;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : undefined;
}

// Express identifies error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  // Messages of an HttpError are written for the client, whatever the status.
  const status = error instanceof HttpError ? error.status : getClientErrorStatus(error);
  if (status !== undefined) {
    const errors = error instanceof HttpError ? error.errors : undefined;
    res.status(status).json({ status: 'error', message: error.message, errors });
    return;
  }

  // Unexpected failures are logged in full but never described to the client.
  console.error(error);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
};
