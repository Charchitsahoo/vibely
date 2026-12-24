import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { HttpError } from '../utils/http-error.ts';

/** Replaces the request body with its validated form, or explains what is wrong with it. */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (result.success) {
      req.body = result.data;
      next();
      return;
    }

    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const fields = issue.code === 'unrecognized_keys' ? issue.keys : [issue.path.join('.')];
      const message =
        issue.code === 'unrecognized_keys' ? 'This field cannot be changed' : issue.message;
      for (const field of fields) {
        if (field) errors[field] ??= message;
      }
    }
    const hasFieldErrors = Object.keys(errors).length > 0;
    throw new HttpError(
      400,
      hasFieldErrors ? 'Some fields need another look' : 'The request body is not valid',
      hasFieldErrors ? errors : undefined,
    );
  };
}
