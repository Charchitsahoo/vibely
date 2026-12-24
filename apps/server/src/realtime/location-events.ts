import { isSameSpot, type LocationService } from '../services/location.service.ts';
import { HttpError } from '../utils/http-error.ts';
import { locationSchema } from '../validation/location.schema.ts';
import type { Broadcaster, RealtimeSocket } from './broadcaster.ts';
import type { LocationReply } from './events.ts';
import type { Presence } from './presence.ts';

interface LocationEventOptions {
  broadcaster: Broadcaster;
  locations: LocationService;
  /** Shortest time between two updates of one person, across all devices. */
  minIntervalMs: number;
  presence: Presence;
}

/** Receives the position of a device that follows it. The account comes from the session. */
export function registerLocationEvents(socket: RealtimeSocket, options: LocationEventOptions) {
  const { broadcaster, locations, minIntervalMs, presence } = options;
  const { userId } = socket.data;

  async function update(input: unknown): Promise<LocationReply> {
    const position = locationSchema.safeParse(input);
    if (!position.success) return { ok: false, reason: 'invalid' };

    const retryAfterMs = presence.reserveUpdate(userId, minIntervalMs);
    if (retryAfterMs > 0) return { ok: false, reason: 'too-soon', retryAfterMs };

    const spotBefore = presence.getUser(userId)?.location ?? null;
    const isFirst = presence.startLive(userId, socket.id);
    try {
      const user = await locations.trackLocation(userId, position.data);
      if (!user.location) return { ok: false, reason: 'sharing-off' };
      // A new spot has already been announced, as part of the change to the account.
      const isUnchanged = isSameSpot(spotBefore, user.location);
      if (isFirst && isUnchanged && presence.isLive(userId)) broadcaster.announceLocation(user);
      return { ok: true, location: user.location };
    } catch (error) {
      if (isFirst) presence.stopLive(userId, socket.id);
      const isOff = error instanceof HttpError && error.status === 409;
      return { ok: false, reason: isOff ? 'sharing-off' : 'unavailable' };
    }
  }

  socket.on('location:update', async (input, reply) => {
    const result = await update(input);
    if (typeof reply === 'function') reply(result);
  });
  socket.on('location:pause', () => presence.stopLive(userId, socket.id));
}
