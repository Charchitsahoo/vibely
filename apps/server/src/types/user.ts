export const VISIBILITIES = ['public', 'friends', 'hidden'] as const;
export const PRESENCE_STATUSES = ['online', 'offline'] as const;

export interface User {
  id: string;
  /** Google's permanent identifier for the account. Email addresses can change. */
  googleId: string;
  email: string;
  username: string;
  displayName: string;
  avatar: string;
  bio: string;
  status: (typeof PRESENCE_STATUSES)[number];
  locationSharing: boolean;
  visibility: (typeof VISIBILITIES)[number];
  createdAt: Date;
  updatedAt: Date;
}

/** What Google provides when an account is created. Everything else has a default. */
export type NewUser = Pick<User, 'googleId' | 'email' | 'username' | 'displayName' | 'avatar'>;

/** The fields people can edit themselves. */
export type ProfileChanges = Partial<
  Pick<User, 'username' | 'displayName' | 'bio' | 'locationSharing' | 'visibility'>
>;

export const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,19}$/;
export const DISPLAY_NAME_MAX_LENGTH = 40;
export const BIO_MAX_LENGTH = 160;
