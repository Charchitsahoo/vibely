import type { Viewer } from '../types/social.ts';
import type { User } from '../types/user.ts';

interface Connection {
  sessionId: string;
  /** Whether this device follows its position at the moment. */
  live: boolean;
  /** Set after a disconnect, until the time to come back is over. */
  leaving?: NodeJS.Timeout;
}

interface Entry {
  connections: Map<string, Connection>;
  /** Unknown for a moment after the first connection. */
  user: User | null;
  lastUpdateAt: number;
  /** Null until they have been loaded. Nobody counts as a friend before that. */
  friendIds: Set<string> | null;
  /** Counts changes, to notice one that happens while the friends are being loaded. */
  friendChanges: number;
}

const NO_FRIENDS: ReadonlySet<string> = new Set();

interface PresenceOptions {
  /** How long someone stays online after their last connection was lost. */
  graceMs: number;
  onOnline: (user: User) => void;
  onOffline: (user: User) => void;
  /** Someone's last device stopped following its position. */
  onLiveEnd: (user: User) => void;
}

export type Presence = ReturnType<typeof createPresence>;

/**
 * Knows who is online, based only on connections the server has accepted. Each browser tab
 * and device is a connection of its own.
 *
 * Everything is kept in the memory of this process. Several server instances would each
 * know only their own part, and would need a shared store and a Socket.IO adapter.
 */
export function createPresence(options: PresenceOptions) {
  const { graceMs, onOnline, onOffline, onLiveEnd } = options;
  const entries = new Map<string, Entry>();

  const isLive = (userId: string): boolean =>
    [...(entries.get(userId)?.connections.values() ?? [])].some(({ live }) => live);

  function remove(userId: string, socketId: string): void {
    const entry = entries.get(userId);
    if (!entry) return;
    const wasLive = isLive(userId);
    entry.connections.delete(socketId);
    if (entry.user && wasLive && !isLive(userId)) onLiveEnd(entry.user);
    if (entry.connections.size > 0) return;
    entries.delete(userId);
    if (entry.user) onOffline(entry.user);
  }

  return {
    isLive,

    connect(userId: string, socketId: string, sessionId: string): void {
      const entry = entries.get(userId) ?? {
        connections: new Map(),
        user: null,
        lastUpdateAt: 0,
        friendIds: null,
        friendChanges: 0,
      };
      entry.connections.set(socketId, { sessionId, live: false });
      entries.set(userId, entry);
    },

    /** Waits before letting go, so that reloading a page does not look like leaving. */
    disconnect(userId: string, socketId: string): void {
      const connection = entries.get(userId)?.connections.get(socketId);
      if (!connection) return;
      clearTimeout(connection.leaving);
      connection.leaving = setTimeout(remove, graceMs, userId, socketId);
    },

    /** Lets go at once, also of a page that was reloaded a moment before signing out. */
    endSession(sessionId: string): void {
      for (const [userId, { connections }] of [...entries]) {
        for (const [socketId, connection] of [...connections]) {
          if (connection.sessionId !== sessionId) continue;
          clearTimeout(connection.leaving);
          remove(userId, socketId);
        }
      }
    },

    /** Keeps what is known about someone up to date, starting from their first connection. */
    update(user: User): void {
      const entry = entries.get(user.id);
      if (!entry) return;
      const isNew = entry.user === null;
      entry.user = user;
      if (isNew) onOnline(user);
    },

    getUser: (userId: string): User | null => entries.get(userId)?.user ?? null,
    countConnections: (userId: string): number => entries.get(userId)?.connections.size ?? 0,
    getOnlineUsers: (): User[] => [...entries.values()].flatMap(({ user }) => user ?? []),
    getConnectedIds: (): string[] => [...entries.keys()],

    getViewer: (userId: string): Viewer => ({
      id: userId,
      friendIds: entries.get(userId)?.friendIds ?? NO_FRIENDS,
    }),

    /** Friends decide who can be seen, so they are kept for everyone who is connected. */
    async loadFriends(userId: string, load: () => Promise<Viewer>): Promise<void> {
      const entry = entries.get(userId);
      while (entry && !entry.friendIds) {
        const { friendChanges } = entry;
        const { friendIds } = await load();
        if (friendChanges === entry.friendChanges) entry.friendIds ??= new Set(friendIds);
      }
    },

    changeFriend(userId: string, friendId: string, isFriend: boolean): void {
      const entry = entries.get(userId);
      if (!entry) return;
      entry.friendChanges += 1;
      if (isFriend) entry.friendIds?.add(friendId);
      else entry.friendIds?.delete(friendId);
    },

    /** Returns whether this is the first device of this person that is live. */
    startLive(userId: string, socketId: string): boolean {
      const connection = entries.get(userId)?.connections.get(socketId);
      if (!connection) return false;
      const isFirst = !isLive(userId);
      connection.live = true;
      return isFirst;
    },

    stopLive(userId: string, socketId: string): void {
      const entry = entries.get(userId);
      const connection = entry?.connections.get(socketId);
      if (!connection?.live) return;
      connection.live = false;
      if (entry?.user && !isLive(userId)) onLiveEnd(entry.user);
    },

    /** For all devices at once, after sharing has been turned off. */
    clearLive(userId: string): void {
      for (const connection of entries.get(userId)?.connections.values() ?? []) {
        connection.live = false;
      }
    },

    /** Milliseconds until the next update is allowed. Zero allows it and starts the wait. */
    reserveUpdate(userId: string, intervalMs: number): number {
      const entry = entries.get(userId);
      if (!entry) return intervalMs;
      const wait = entry.lastUpdateAt + intervalMs - Date.now();
      if (wait > 0) return wait;
      entry.lastUpdateAt = Date.now();
      return 0;
    },

    close(): void {
      for (const { connections } of entries.values()) {
        for (const { leaving } of connections.values()) clearTimeout(leaving);
      }
      entries.clear();
    },
  };
}
