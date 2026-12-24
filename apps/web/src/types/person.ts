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
  location:
    | (Coordinates & {
        updatedDaysAgo: number;
        /** Whether the spot follows them. Only known from real-time updates. */
        live?: boolean;
      })
    | null;
}

export type PersonOnMap = Person & { location: NonNullable<Person['location']> };

export interface Profile extends Omit<Person, 'location'> {
  bio: string;
  onMap: boolean;
}

export function isOnMap(person: Person): person is PersonOnMap {
  return person.location !== null;
}
