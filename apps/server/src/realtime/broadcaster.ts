import type { Server, Socket } from 'socket.io';
import { toLiveSummary } from '../controllers/person.ts';
import { isSameSpot } from '../services/location.service.ts';
import type { UserChange } from '../services/user-changes.ts';
import { canSee } from '../services/visibility.ts';
import type { AvatarAction } from '../types/social.ts';
import type { User } from '../types/user.ts';
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from './events.ts';
import type { Presence } from './presence.ts';

export type RealtimeServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;
export type RealtimeSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

const ONLINE_LIMIT = 200;

export const toUserRoom = (userId: string): string => `user:${userId}`;

export type Broadcaster = ReturnType<typeof createBroadcaster>;

/**
 * The only place that sends anything about people. It checks for every single recipient
 * whether they may see the person, and only passes on public details.
 */
export function createBroadcaster(io: RealtimeServer, getPresence: () => Presence) {
  const describe = (user: User) => ({
    person: toLiveSummary(user, getPresence().isLive(user.id)),
  });
  const send = (userId: string) => io.to(toUserRoom(userId));

  function getViewers(person: User): string[] {
    return getPresence()
      .getConnectedIds()
      .filter((viewerId) => canSee(getPresence().getViewer(viewerId), person));
  }

  function getOnlinePeople(viewerId: string) {
    const viewer = getPresence().getViewer(viewerId);
    const visible = getPresence()
      .getOnlineUsers()
      .filter((user) => canSee(viewer, user));
    return {
      people: visible.slice(0, ONLINE_LIMIT).map((user) => describe(user).person),
      hasMore: visible.length > ONLINE_LIMIT,
    };
  }

  function hasNewDetails({ before, after }: UserChange): boolean {
    return (['username', 'displayName', 'avatar'] as const).some(
      (key) => before[key] !== after[key],
    );
  }

  return {
    announceOnline(user: User): void {
      for (const viewer of getViewers(user)) send(viewer).emit('presence:online', describe(user));
    },

    announceOffline(user: User): void {
      for (const viewer of getViewers(user)) {
        send(viewer).emit('presence:offline', { id: user.id });
      }
    },

    /** Someone started or stopped being live, without a new spot. */
    announceLocation(user: User): void {
      if (!user.location) return;
      for (const viewer of getViewers(user)) send(viewer).emit('location:changed', describe(user));
    },

    /** Passes on what a change means for everyone who saw the person before, or does now. */
    announceChange(change: UserChange): void {
      const { before, after } = change;
      const presence = getPresence();
      const { id } = after;
      if (!after.locationSharing) presence.clearLive(id);
      const wasOnline = presence.getUser(id) !== null;
      presence.update(after);

      const moved = !isSameSpot(before.location, after.location);
      for (const viewer of presence.getConnectedIds()) {
        const viewerWithFriends = presence.getViewer(viewer);
        const saw = canSee(viewerWithFriends, before);
        if (canSee(viewerWithFriends, after)) {
          if (wasOnline && (!saw || hasNewDetails(change))) {
            send(viewer).emit('presence:online', describe(after));
          }
          if (after.location && (!saw || moved)) {
            send(viewer).emit('location:changed', describe(after));
          }
          if (saw && before.location && !after.location) {
            send(viewer).emit('location:removed', { id });
          }
        } else if (saw) {
          if (wasOnline) send(viewer).emit('presence:offline', { id });
          if (before.location) send(viewer).emit('location:removed', { id });
        }
      }

      // Someone's own tabs and devices.
      if (before.locationSharing && !after.locationSharing) send(id).emit('location:disabled');
      if (after.location && moved) send(id).emit('location:changed', describe(after));
      if (before.visibility !== after.visibility) {
        send(id).emit('visibility:changed', { visibility: after.visibility });
      }
    },

    /** Only people who are on the map have an avatar that others can see. */
    announceAction(user: User, action: AvatarAction): void {
      const message = { id: user.id, action };
      send(user.id).emit('avatar:action', message);
      if (!user.location) return;
      for (const viewer of getViewers(user)) send(viewer).emit('avatar:action', message);
    },

    /** Tells a new connection who is online. */
    welcome(socket: RealtimeSocket): void {
      socket.emit('connection:status', { status: 'ready' });
      socket.emit('presence:update', getOnlinePeople(socket.data.userId));
    },

    /** Replaces the list on all devices of someone who can see different people now. */
    sendOnlinePeople(userId: string): void {
      send(userId).emit('presence:update', getOnlinePeople(userId));
    },
  };
}
