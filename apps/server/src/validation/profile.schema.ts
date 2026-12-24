import { z } from 'zod';
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  USERNAME_PATTERN,
  VISIBILITIES,
} from '../types/user.ts';
import { hasVisibleText, toSingleLine } from '../utils/text.ts';

const RESERVED_USERNAMES = new Set(['admin', 'administrator', 'moderator', 'support', 'vibely']);

const singleLine = z.string().transform(toSingleLine);

/** Changes to the signed-in person's own profile. Unknown fields are rejected. */
export const profileChangesSchema = z
  .strictObject({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        USERNAME_PATTERN,
        'Use 3 to 20 letters, numbers or underscores, starting with a letter',
      )
      .refine((value) => !RESERVED_USERNAMES.has(value), 'That username is reserved'),
    displayName: singleLine.pipe(
      z
        .string()
        .max(
          DISPLAY_NAME_MAX_LENGTH,
          `The display name can have up to ${DISPLAY_NAME_MAX_LENGTH} characters`,
        )
        .refine(hasVisibleText, 'Enter a display name'),
    ),
    bio: singleLine.pipe(
      z.string().max(BIO_MAX_LENGTH, `The bio can have up to ${BIO_MAX_LENGTH} characters`),
    ),
    locationSharing: z.boolean('Choose on or off'),
    visibility: z.enum(VISIBILITIES, 'Choose who can see your location'),
  })
  .partial();
