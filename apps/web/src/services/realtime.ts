import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/realtime';

export type RealtimeSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Prepares the connection without opening it. The browser sends the session cookie along,
 * which is all the server needs to know who this is.
 */
export function createSocket(): RealtimeSocket {
  return io({
    path: '/api/socket',
    autoConnect: false,
    // Not every host and network lets WebSockets through.
    transports: ['websocket', 'polling'],
    tryAllTransports: true,
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 30_000,
  });
}
