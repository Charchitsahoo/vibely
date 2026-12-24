import type { ErrorRequestHandler } from 'express';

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

  const status = getClientErrorStatus(error);
  if (status !== undefined) {
    res.status(status).json({ status: 'error', message: error.message });
    return;
  }

  // Unexpected failures are logged in full but never described to the client.
  console.error(error);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
};
