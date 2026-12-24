import { z } from 'zod';
import type { MapArea } from '../repositories/people.repository.ts';
import { VISIBILITIES } from '../types/user.ts';
import { toSingleLine } from '../utils/text.ts';

const latitude = z
  .number('Enter a number')
  .min(-90, 'Must be between -90 and 90')
  .max(90, 'Must be between -90 and 90');
const longitude = z
  .number('Enter a number')
  .min(-180, 'Must be between -180 and 180')
  .max(180, 'Must be between -180 and 180');

export const locationSchema = z.strictObject({ latitude, longitude });

export const sharingChangesSchema = z
  .strictObject({
    enabled: z.boolean('Choose on or off'),
    visibility: z.enum(VISIBILITIES, 'Choose who can see you'),
  })
  .partial();

export type SharingInput = z.infer<typeof sharingChangesSchema>;

/** Everything in a query arrives as text. */
const numberText = z
  .string('Enter a number')
  .regex(/^-?\d{1,5}(\.\d{1,15})?$/, 'Enter a number')
  .transform(Number);

export interface MapQuery {
  area?: MapArea;
  /** Days since the last update. */
  updatedWithin?: number;
}

export const mapQuerySchema = z
  .strictObject({
    latitude: numberText.pipe(latitude),
    longitude: numberText.pipe(longitude),
    radius: numberText.pipe(
      z.number().min(1, 'Must be 1 km or more').max(20_000, 'Must be 20000 km or less'),
    ),
    updatedWithin: numberText.pipe(
      z
        .int('Enter whole days')
        .min(1, 'Must be 1 day or more')
        .max(365, 'Must be 365 days or less'),
    ),
  })
  .partial()
  .transform((query, context): MapQuery => {
    const { latitude, longitude, radius: radiusKm, updatedWithin } = query;
    if (latitude !== undefined && longitude !== undefined && radiusKm !== undefined) {
      return { area: { latitude, longitude, radiusKm }, updatedWithin };
    }
    if (latitude !== undefined || longitude !== undefined || radiusKm !== undefined) {
      const message = 'Send latitude, longitude and radius together';
      context.addIssue({ code: 'custom', path: ['radius'], message });
    }
    return { updatedWithin };
  });

export interface SearchQuery {
  q: string;
}

export const searchQuerySchema = z.strictObject({
  q: z
    .string('Enter a name')
    .transform((text) => toSingleLine(text).replace(/^@/, ''))
    .pipe(z.string().min(1, 'Enter a name').max(40, 'Use up to 40 characters')),
});
