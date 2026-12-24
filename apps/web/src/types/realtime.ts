import type { Visibility } from './account';
import type { Coordinates, Person, PersonOnMap } from './person';

export type LocationReply =
  | { ok: true; location: Coordinates & { updatedAt: string } }
  | {
      ok: false;
      reason: 'invalid' | 'too-soon' | 'sharing-off' | 'unavailable';
      retryAfterMs?: number;
    };

export interface ServerToClientEvents {
  'connection:status': (message: { status: 'ready' | 'session-ended' | 'restarting' }) => void;
  /** Everyone who is online, after connecting. */
  'presence:update': (message: { people: Person[]; hasMore: boolean }) => void;
  'presence:online': (message: { person: Person }) => void;
  /** Someone went offline or can no longer be seen. */
  'presence:offline': (message: { id: string }) => void;
  'location:changed': (message: { person: PersonOnMap }) => void;
  'location:removed': (message: { id: string }) => void;
  /** Sharing was turned off on one of the signed-in person's own devices. */
  'location:disabled': () => void;
  'visibility:changed': (message: { visibility: Visibility }) => void;
}

export interface ClientToServerEvents {
  'location:update': (position: Coordinates, reply: (reply: LocationReply) => void) => void;
  'location:pause': () => void;
}

/** Why the server refused a connection. */
export type RefusalCode = 'unauthorized' | 'unavailable' | 'too-many';

/**
 * connecting: for the first time. reconnecting: the connection was lost a moment ago.
 * disconnected: the device is offline, or the server has not answered for a while.
 */
export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

/** live: online, and their spot follows them. */
export type Presence = 'live' | 'online' | 'offline';
