import type { Server as HttpServer } from 'node:http';
import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import type { Services } from '../services/index.ts';
import { createCookies } from '../utils/cookies.ts';
import { createAuthentication } from './authenticate.ts';
import {
  createBroadcaster,
  type RealtimeServer,
  type RealtimeSocket,
  toUserRoom,
} from './broadcaster.ts';
import { registerLocationEvents } from './location-events.ts';
import { createPresence } from './presence.ts';
import { forwardSocialEvents, registerTypingEvents } from './social-events.ts';
import { createSocketServerOptions } from './socket-options.ts';

export interface RealtimeOptions {
  appUrl: string;
  isDatabaseReady: () => boolean;
  services: Services;
  trustedProxies: number;
  /** Time to come back after a lost connection before someone counts as offline. */
  graceMs?: number;
  minUpdateIntervalMs?: number;
  /** How often expired sessions are looked for. */
  expiryCheckMs?: number;
}

/** Adds real-time connections to the HTTP server that also runs the REST API. */
export function startRealtime(server: HttpServer, options: RealtimeOptions) {
  const { appUrl, isDatabaseReady, services, trustedProxies } = options;
  const { graceMs = 5_000, minUpdateIntervalMs = 3_000, expiryCheckMs = 30_000 } = options;

  const io: RealtimeServer = new Server(server, createSocketServerOptions(appUrl));
  io.engine.use(cookieParser());

  const broadcaster = createBroadcaster(io, () => presence);
  const presence = createPresence({
    graceMs,
    onOnline: broadcaster.announceOnline,
    onOffline: broadcaster.announceOffline,
    onLiveEnd: broadcaster.announceLocation,
  });

  /**
   * Finds out who someone's friends are, and looks them up again, because their settings
   * may have changed while connecting.
   */
  async function introduce(socket: RealtimeSocket): Promise<void> {
    const { userId } = socket.data;
    try {
      await presence.loadFriends(userId, () => services.friends.getViewer(userId));
      broadcaster.welcome(socket);
      if (presence.getUser(userId)) return;
      await services.userChanges.apply(userId, async (user) => {
        if (!presence.getUser(userId)) presence.update(user);
        return user;
      });
    } catch {
      // The client tries again a little later.
      socket.disconnect(true);
    }
  }

  function endSessions(isOver: (socket: RealtimeSocket) => boolean): void {
    for (const socket of io.sockets.sockets.values()) {
      if (!isOver(socket)) continue;
      socket.emit('connection:status', { status: 'session-ended' });
      socket.disconnect(true);
      presence.endSession(socket.data.sessionId);
    }
  }

  io.use(
    createAuthentication({
      cookies: createCookies(appUrl),
      countConnections: (userId) => presence.countConnections(userId),
      isDatabaseReady,
      sessions: services.sessions,
      trustedProxies,
    }),
  );

  io.on('connection', (socket) => {
    const { userId, sessionId } = socket.data;
    void socket.join(toUserRoom(userId));
    presence.connect(userId, socket.id, sessionId);
    socket.on('disconnect', () => presence.disconnect(userId, socket.id));
    registerLocationEvents(socket, {
      broadcaster,
      locations: services.locations,
      minIntervalMs: minUpdateIntervalMs,
      presence,
    });
    registerTypingEvents(socket, io, presence);
    void introduce(socket);
  });

  services.userChanges.onChange(broadcaster.announceChange);
  forwardSocialEvents(services.socialEvents, { broadcaster, io, presence });
  services.sessions.onEnd((sessionId) => {
    endSessions(({ data }) => data.sessionId === sessionId);
    presence.endSession(sessionId);
  });
  const expiryCheck = setInterval(
    () => endSessions(({ data }) => data.expiresAt <= Date.now()),
    expiryCheckMs,
  );
  expiryCheck.unref();

  return {
    sockets: io.sockets.sockets,

    /** Also closes the HTTP server. */
    async close(): Promise<void> {
      clearInterval(expiryCheck);
      io.emit('connection:status', { status: 'restarting' });
      await io.close();
      presence.close();
    },
  };
}
