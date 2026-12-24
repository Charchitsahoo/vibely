import { useSyncExternalStore } from 'react';
import { getPresence, type LiveState } from '../services/live-store';
import type { Presence } from '../types/realtime';
import { useSocket } from './useSocket';

/** Reads from what the server says. Only renders again when the selected part changes. */
export function useLiveState<T>(select: (state: LiveState) => T): T {
  const { store } = useSocket();
  return useSyncExternalStore(store.subscribe, () => select(store.getState()));
}

/** Whether someone is online, or undefined when it is not known. */
export function usePresence(id: string): Presence | undefined {
  return useLiveState((state) => getPresence(state, id));
}
