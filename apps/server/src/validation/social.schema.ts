import { z } from 'zod';
import { ACTIONS, GIFTS, MESSAGE_MAX_LENGTH, REACTIONS } from '../types/social.ts';
import { hasVisibleText, toMessageText } from '../utils/text.ts';

const id = z.string('Choose a person').regex(/^[0-9a-f]{24}$/, 'This is not a valid ID');

export const idSchema = z.object({ id });

export const friendRequestSchema = z.strictObject({ userId: id });

export const messageSchema = z.strictObject({
  text: z
    .string('Write a message')
    .transform(toMessageText)
    .pipe(
      z
        .string()
        .max(MESSAGE_MAX_LENGTH, `A message can have up to ${MESSAGE_MAX_LENGTH} characters`)
        .refine(hasVisibleText, 'Write a message'),
    ),
});

export const messagesQuerySchema = z.strictObject({ before: id.optional() });
export type MessagesQuery = z.infer<typeof messagesQuerySchema>;

/** Without an ID, everything is marked as read. */
export const readNotificationsSchema = z.strictObject({ id: id.optional() });

export const actionSchema = z.strictObject({ action: z.enum(ACTIONS, 'Choose an action') });

export const interactionSchema = z.discriminatedUnion('kind', [
  z.strictObject({ userId: id, kind: z.literal('reaction'), item: z.enum(REACTIONS) }),
  z.strictObject({ userId: id, kind: z.literal('gift'), item: z.enum(GIFTS) }),
]);
export type InteractionInput = z.infer<typeof interactionSchema>;

export const typingSchema = z.strictObject({ to: id });
