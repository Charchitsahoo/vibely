export const VISIBILITIES = ['public', 'friends', 'hidden'] as const;
export const PRESENCE_STATUSES = ['online', 'offline'] as const;

export type Visibility = (typeof VISIBILITIES)[number];

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** A spot near someone. Exact positions are never stored. */
export interface ApproximateLocation extends Coordinates {
  updatedAt: Date;
}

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
  /** Who can find this person, in search as well as on the map. */
  visibility: Visibility;
  /** Only set while location sharing is on. */
  location: ApproximateLocation | null;
  createdAt: Date;
  updatedAt: Date;
}

/** What Google provides when an account is created. Everything else has a default. */
export type NewUser = Pick<User, 'googleId' | 'email' | 'username' | 'displayName' | 'avatar'>;

/** The parts of a profile people can edit themselves. */
export type ProfileChanges = Partial<Pick<User, 'username' | 'displayName' | 'bio'>>;

export type SharingChanges = Partial<Pick<User, 'locationSharing' | 'visibility'>>;

/** What people can see about each other. Private details, such as the email, stay out. */
export type Person = Pick<User, 'id' | 'username' | 'displayName' | 'avatar' | 'bio' | 'location'>;

export const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,19}$/;
export const DISPLAY_NAME_MAX_LENGTH = 40;
export const BIO_MAX_LENGTH = 160;
