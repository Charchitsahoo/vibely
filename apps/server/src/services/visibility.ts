import type { User } from '../types/user.ts';

/**
 * Decides who can be seen, for everything that is sent without being asked for. It has to
 * match visibleTo in the people repository, which applies the same rule to queries.
 * Friends do not exist yet, so people who only want to be seen by friends are invisible.
 */
export function canSee(viewerId: string, person: Pick<User, 'id' | 'visibility'>): boolean {
  return person.id !== viewerId && person.visibility === 'public';
}
