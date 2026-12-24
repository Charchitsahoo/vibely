export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Someone else, as shown on the map and in lists. */
export interface Person {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  /** An approximate spot, or null when there is none to see. */
  location: (Coordinates & { updatedDaysAgo: number }) | null;
  /** Left out as long as the API does not know who is online. */
  online?: boolean;
}

export type PersonOnMap = Person & { location: NonNullable<Person['location']> };

export interface Profile extends Omit<Person, 'location'> {
  bio: string;
  onMap: boolean;
}

export function isOnMap(person: Person): person is PersonOnMap {
  return person.location !== null;
}
