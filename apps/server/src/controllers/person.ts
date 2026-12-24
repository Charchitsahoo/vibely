import type { Person } from '../types/user.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

/** What lists and the map show about other people. */
export function toSummary({ id, username, displayName, avatar, location }: Person) {
  return {
    id,
    username,
    displayName,
    avatar,
    location: location && {
      latitude: location.latitude,
      longitude: location.longitude,
      // Whole days, because the exact time would show when someone was using Vibely.
      updatedDaysAgo: Math.max(0, Math.floor((Date.now() - location.updatedAt.getTime()) / DAY_MS)),
    },
  };
}

/** The same for real-time updates, which also know whether someone is moving right now. */
export function toLiveSummary(person: Person, live: boolean) {
  const { location, ...summary } = toSummary(person);
  return { ...summary, location: location && { ...location, live } };
}

/** A public profile. It tells whether someone is on the map, but not where. */
export function toProfile({ id, username, displayName, avatar, bio, location }: Person) {
  return { id, username, displayName, avatar, bio, onMap: location !== null };
}
