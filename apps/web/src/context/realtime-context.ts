import { createContext } from 'react';
import type { LiveStore } from '../services/live-store';
import type { RealtimeSocket } from '../services/realtime';
import type { ConnectionState } from '../types/realtime';

export interface RealtimeContextValue {
  socket: RealtimeSocket;
  store: LiveStore;
  state: ConnectionState;
  /** How often the connection has come back. Whatever happened in between was missed. */
  reconnections: number;
  /** Tries again without waiting any longer. */
  reconnect: () => void;
}

export const RealtimeContext = createContext<RealtimeContextValue | null>(null);
