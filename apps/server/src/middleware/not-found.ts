import type { RequestHandler } from 'express';
import { HttpError } from '../utils/http-error.ts';

export const notFound: RequestHandler = (req) => {
  throw new HttpError(404, `Cannot ${req.method} ${req.baseUrl}${req.path}`);
};
