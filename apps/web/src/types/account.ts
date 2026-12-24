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
  visibility: Visibility;
  createdAt: string;
}

/** The parts of an account people can change themselves. */
export type EditableProfile = Pick<
  Account,
  'username' | 'displayName' | 'bio' | 'locationSharing' | 'visibility'
>;
