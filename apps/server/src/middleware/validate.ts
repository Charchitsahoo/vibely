import type { RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import { HttpError } from '../utils/http-error.ts';

/** Returns the validated input, or explains what is wrong with it. */
function parse(schema: ZodType, input: unknown, part: string): unknown {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const isUnknown = issue.code === 'unrecognized_keys';
    const fields = isUnknown ? issue.keys : [issue.path.join('.')];
    for (const field of fields) {
      if (field) errors[field] ??= isUnknown ? 'This field cannot be changed' : issue.message;
    }
  }
  const hasFieldErrors = Object.keys(errors).length > 0;
  throw new HttpError(
    400,
    hasFieldErrors ? 'Some fields need another look' : `The request ${part} is not valid`,
    hasFieldErrors ? errors : undefined,
  );
}

/** Replaces the request body with its validated form. */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = parse(schema, req.body, 'body');
    next();
  };
}

/** For the parts of the address. Leaves them as they are. */
export function validateParams(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    parse(schema, req.params, 'address');
    next();
  };
}

export function validateQuery(schema: ZodType): RequestHandler {
  return (req, res, next) => {
    // Express does not allow replacing req.query.
    res.locals.query = parse(schema, req.query, 'query');
    next();
  };
}

/** The validated query. Only available on routes that use validateQuery. */
export function getQuery<T>(res: Response): T {
  return res.locals.query as T;
}
