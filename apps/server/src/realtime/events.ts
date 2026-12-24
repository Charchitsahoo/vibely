import type { toLiveSummary } from '../controllers/person.ts';
import type { Coordinates, Visibility } from '../types/user.ts';

/** Someone else, as shown on the map and in lists. */
export type LivePerson = ReturnType<typeof toLiveSummary>;

/**
 * ready: the connection has been accepted.
 * session-ended: the person signed out, or the session expired.
 * restarting: the server is shutting down and should be back soon.
 */
export type ConnectionStatus = 'ready' | 'session-ended' | 'restarting';

export type LocationReply =
  | { ok: true; location: Coordinates & { updatedAt: Date } }
  | {
      ok: false;
      reason: 'invalid' | 'too-soon' | 'sharing-off' | 'unavailable';
      retryAfterMs?: number;
    };

export interface ServerToClientEvents {
  'connection:status': (message: { status: ConnectionStatus }) => void;
  /** Everyone who is online, after connecting. */
  'presence:update': (message: { people: LivePerson[]; hasMore: boolean }) => void;
  /** Someone came online, became visible or changed their details. */
  'presence:online': (message: { person: LivePerson }) => void;
  /** Someone went offline or can no longer be seen. */
  'presence:offline': (message: { id: string }) => void;
  'location:changed': (message: { person: LivePerson }) => void;
  'location:removed': (message: { id: string }) => void;
  /** For someone's own devices: sharing was turned off on one of them. */
  'location:disabled': () => void;
  /** For someone's own devices: the audience was changed on one of them. */
  'visibility:changed': (message: { visibility: Visibility }) => void;
}

/** Everything else a client sends is ignored. The arguments are checked before use. */
export interface ClientToServerEvents {
  'location:update': (position: unknown, reply?: (reply: LocationReply) => void) => void;
  /** This device no longer follows its position. The last spot stays on the map. */
  'location:pause': () => void;
}

export interface SocketData {
  userId: string;
  sessionId: string;
  expiresAt: number;
  /** Whether the session is over, so there is no point in waiting for a reconnection. */
  ended?: boolean;
}

/** Why a connection was refused, as found in the data of the client's connect_error. */
export type RefusalCode = 'unauthorized' | 'unavailable' | 'too-many';
