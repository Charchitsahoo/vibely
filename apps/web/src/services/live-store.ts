import type { Person, PersonOnMap } from '../types/person';
import type { Presence } from '../types/realtime';

interface SpotChange {
  /** The person with their new spot, or null when they have left the map. */
  person: PersonOnMap | null;
  /** When it arrived, to tell whether a list was loaded before or after. */
  at: number;
}

export interface LiveState {
  /** People who are online, or null while there is no connection and nobody knows. */
  online: ReadonlyMap<string, Person> | null;
  /** Whether there are more people online than the list holds. */
  hasMore: boolean;
  /** Changes to the map since it was opened. */
  spots: ReadonlyMap<string, SpotChange>;
}

export type LiveStore = ReturnType<typeof createLiveStore>;

/** What the server has said about other people. Components only read the part they need. */
export function createLiveStore() {
  let state: LiveState = { online: null, hasMore: false, spots: new Map() };
  const listeners = new Set<() => void>();

  function change(changes: Partial<LiveState>): void {
    state = { ...state, ...changes };
    for (const listener of listeners) listener();
  }

  function withPerson(person: Person): Partial<LiveState> {
    return state.online ? { online: new Map(state.online).set(person.id, person) } : {};
  }

  function withSpot(id: string, person: PersonOnMap | null): Partial<LiveState> {
    return { spots: new Map(state.spots).set(id, { person, at: performance.now() }) };
  }

  return {
    getState: () => state,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    setOnline(people: readonly Person[], hasMore: boolean): void {
      change({ online: new Map(people.map((person) => [person.id, person])), hasMore });
    },

    /** Without a connection, nobody may be shown as online or live. */
    forgetOnline: () => change({ online: null, hasMore: false }),

    addOnline: (person: Person) => change(withPerson(person)),

    removeOnline(id: string): void {
      if (!state.online?.has(id)) return;
      const online = new Map(state.online);
      online.delete(id);
      change({ online });
    },

    setSpot(person: PersonOnMap): void {
      const isOnline = state.online?.has(person.id);
      change({ ...withSpot(person.id, person), ...(isOnline && withPerson(person)) });
    },

    removeSpot(id: string): void {
      const person = state.online?.get(id);
      change({ ...withSpot(id, null), ...(person && withPerson({ ...person, location: null })) });
    },
  };
}

/** Returns undefined when it is not known. */
export function getPresence({ online, hasMore }: LiveState, id: string): Presence | undefined {
  if (!online) return undefined;
  const person = online.get(id);
  if (person) return person.location?.live ? 'live' : 'online';
  return hasMore ? undefined : 'offline';
}

interface LoadedPeople {
  people: readonly PersonOnMap[];
  /** When they were asked for. Anything that arrived later is newer. */
  loadedAt: number;
}

/** Brings a loaded list up to date with everything that has happened since. */
export function mergeSpots(
  { people, loadedAt }: LoadedPeople,
  spots: LiveState['spots'],
  belongs: (person: PersonOnMap) => boolean,
): PersonOnMap[] {
  const merged = new Map(people.map((person) => [person.id, person]));
  for (const [id, { person, at }] of spots) {
    if (at < loadedAt) continue;
    if (person && belongs(person)) merged.set(id, person);
    else merged.delete(id);
  }
  return [...merged.values()];
}
