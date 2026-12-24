import type { toLiveSummary, toSummary } from '../controllers/person.ts';
import type { toNotification } from '../controllers/social.controller.ts';
import type { AvatarAction, Interaction, Message } from '../types/social.ts';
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

  /** Someone's avatar does something on the map. Also sent to their own devices. */
  'avatar:action': (message: { id: string; action: AvatarAction }) => void;
  /** A reaction or a gift, for the sender and the recipient. */
  'interaction:new': (
    message: Interaction & { from: ReturnType<typeof toSummary>; to: string },
  ) => void;
  /** Whether this person is a friend now, or null when only a request has changed. */
  'friends:changed': (message: { id: string; friends: boolean | null }) => void;
  /** For both people in the conversation. */
  'message:new': (message: { message: Message }) => void;
  /** For someone's own devices: the messages from this person have been read. */
  'messages:read': (message: { id: string }) => void;
  /** This friend is writing. */
  'chat:typing': (message: { id: string }) => void;
  'notification:new': (message: {
    notification: ReturnType<typeof toNotification>;
    unread: number;
  }) => void;
  'notifications:read': () => void;
}

/** Everything else a client sends is ignored. The arguments are checked before use. */
export interface ClientToServerEvents {
  'location:update': (position: unknown, reply?: (reply: LocationReply) => void) => void;
  /** This device no longer follows its position. The last spot stays on the map. */
  'location:pause': () => void;
  /** Content: { to }, the ID of a friend. */
  'chat:typing': (input: unknown) => void;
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
