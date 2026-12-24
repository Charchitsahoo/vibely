import type { Coordinates } from '../types/person';
import type { LocationReply } from '../types/realtime';
import { type Fix, PositionError, watchPosition } from './geolocation';
import { roundPosition } from './location';
import { createLocationSender, type SendResult } from './location-sender';
import type { RealtimeSocket } from './realtime';

const REPLY_TIMEOUT_MS = 10_000;

interface TrackerOptions {
  socket: RealtimeSocket;
  /** The server has saved a spot for the current position. */
  onSaved: (location: Extract<LocationReply, { ok: true }>['location']) => void;
  /** The device has lost its position, or found it again. */
  onSignal: (found: boolean) => void;
  /** Tracking has ended by itself, because the browser or the server does not allow it. */
  onEnd: (reason: 'denied' | 'sharing-off') => void;
}

export type Tracker = ReturnType<typeof createTracker>;

/**
 * Follows the position of this device. The browser asks for permission right away, but
 * nothing is sent before follow is called.
 */
export function createTracker({ socket, onSaved, onSignal, onEnd }: TrackerOptions) {
  let following = false;
  let latest: Fix | null = null;
  let signal = true;
  let resolveFirst: (position: Coordinates) => void;
  let rejectFirst: (error: PositionError) => void;
  const position = new Promise<Coordinates>((resolve, reject) => {
    resolveFirst = resolve;
    rejectFirst = reject;
  });

  async function send(fix: Fix): Promise<SendResult> {
    // Socket.IO would keep the message, and deliver an old position later.
    if (!socket.connected) return { ok: false };
    try {
      const reply = await socket
        .timeout(REPLY_TIMEOUT_MS)
        .emitWithAck('location:update', roundPosition(fix));
      if (!following) return { ok: true };
      if (reply.ok) {
        onSaved(reply.location);
      } else if (reply.reason === 'sharing-off') {
        stop();
        onEnd('sharing-off');
      }
      return reply;
    } catch {
      return { ok: false };
    }
  }

  const sender = createLocationSender({ send });

  const stopWatching = watchPosition({
    onFix(fix) {
      latest = fix;
      resolveFirst(fix);
      if (!following) return;
      if (signal) return sender.offer(fix);
      signal = true;
      sender.offer(fix);
      sender.resend();
      onSignal(true);
    },
    onProblem(error) {
      if (!latest || error.reason === 'denied') {
        const wasFollowing = following;
        rejectFirst(error);
        stop();
        if (wasFollowing) onEnd('denied');
      } else if (error.reason === 'unavailable' && following && signal) {
        // Nobody should see an old spot as live. The browser keeps looking for a new one.
        signal = false;
        pause();
        onSignal(false);
      }
      // A device that does not move can run into the timeout, which means nothing.
    },
  });

  function pause(): void {
    if (socket.connected) socket.emit('location:pause');
  }

  function stop(): void {
    stopWatching();
    sender.stop();
    if (following) pause();
    following = false;
    // Has no effect if there was a position already.
    rejectFirst(new PositionError('unavailable'));
  }

  return {
    /** The first position, or the reason why there is none. */
    position,

    follow(): void {
      following = true;
      if (latest) sender.offer(latest);
    },

    /** Tells a new connection that this device is live. */
    resend(): void {
      if (following && signal) sender.resend();
    },

    stop,
  };
}
