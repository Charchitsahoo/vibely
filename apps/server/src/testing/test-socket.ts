import { io, type Socket } from 'socket.io-client';
import type {
  LivePerson,
  LocationReply,
  RefusalCode,
  ServerToClientEvents,
} from '../realtime/events.ts';
import { SOCKET_PATH } from '../realtime/socket-options.ts';
import { APP_URL } from './test-app.ts';

type Message = { event: string; people?: LivePerson[] } & Record<string, unknown>;
type ClientSocket = Socket<ServerToClientEvents, Record<string, (...args: unknown[]) => void>>;

const WAIT_MS = 2_000;

export interface ConnectOptions {
  cookies?: Map<string, string>;
  origin?: string;
  transport?: 'websocket' | 'polling';
  auth?: Record<string, unknown>;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Opens a real connection over the network, and records everything that arrives. */
export function openSocket(baseUrl: string, options: ConnectOptions = {}) {
  const { cookies = new Map(), origin = APP_URL, transport = 'websocket', auth } = options;
  const messages: Message[] = [];
  const socket: ClientSocket = io(baseUrl, {
    path: SOCKET_PATH,
    transports: [transport],
    forceNew: true,
    reconnectionDelay: 50,
    reconnectionDelayMax: 100,
    ...(auth && { auth }),
    extraHeaders: {
      Origin: origin,
      Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
    },
  });
  socket.onAny((event: string, message?: object) => messages.push({ event, ...message }));

  /** Waits for a message that has arrived already, or still will. Uses each one once. */
  async function next(event: string): Promise<Message> {
    const end = Date.now() + WAIT_MS;
    for (;;) {
      const index = messages.findIndex((message) => message.event === event);
      if (index >= 0) return messages.splice(index, 1)[0]!;
      if (Date.now() > end) throw new Error(`No ${event}. Got ${JSON.stringify(messages)}`);
      await sleep(5);
    }
  }

  return {
    socket,
    messages,
    next,
    getEvents: () => messages.map(({ event }) => event),
    send: (event: string, ...args: unknown[]) =>
      socket.timeout(WAIT_MS).emitWithAck(event, ...args) as Promise<LocationReply>,
    close: () => socket.disconnect(),
  };
}

/** Why the server did not accept a connection. */
export function getRefusal(baseUrl: string, options: ConnectOptions = {}) {
  const { socket } = openSocket(baseUrl, options);
  return new Promise<RefusalCode | 'blocked'>((resolve, reject) => {
    socket.once('connect', () => reject(new Error('The connection was accepted')));
    socket.once('connect_error', (error: Error & { data?: { code: RefusalCode } }) => {
      socket.disconnect();
      resolve(error.data?.code ?? 'blocked');
    });
  }).finally(() => socket.disconnect());
}
