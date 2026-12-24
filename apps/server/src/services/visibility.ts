import type { Viewer } from '../types/social.ts';
import type { User } from '../types/user.ts';

/**
 * Decides who can be seen, for everything that is sent without being asked for. It has to
 * match visibleTo in the people repository, which applies the same rule to queries.
 */
export function canSee(viewer: Viewer, person: Pick<User, 'id' | 'visibility'>): boolean {
  if (person.id === viewer.id) return false;
  if (person.visibility === 'public') return true;
  return person.visibility === 'friends' && viewer.friendIds.has(person.id);
}
