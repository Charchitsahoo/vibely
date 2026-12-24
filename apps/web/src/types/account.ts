import type { Coordinates } from './person';

export type Visibility = 'public' | 'friends' | 'hidden';

/** The signed-in person's own account, as returned by the API. */
export interface Account {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatar: string;
  bio: string;
  locationSharing: boolean;
  /** Who can find this person, in search as well as on the map. */
  visibility: Visibility;
  /** The approximate spot that Vibely keeps while sharing is on. */
  location: (Coordinates & { updatedAt: string }) | null;
  createdAt: string;
}

/** The parts of a profile people can change themselves. */
export type EditableProfile = Pick<Account, 'username' | 'displayName' | 'bio'>;
