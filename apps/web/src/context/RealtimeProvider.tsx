import { type ReactNode, useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react';
import { useAccount, useAuth } from '../hooks/useAuth';
import { createLiveStore } from '../services/live-store';
import { createSocket } from '../services/realtime';
import type { ConnectionState, RefusalCode, ServerToClientEvents } from '../types/realtime';
import { RealtimeContext, type RealtimeContextValue } from './realtime-context';

const REFUSED_RETRY_MS = 10_000;
/** After this many failed attempts in a row, it is more than a hiccup. */
const HICCUP_ATTEMPTS = 4;

interface ListenerMap extends ServerToClientEvents {
  connect: () => void;
  connect_error: (error: Error & { data?: { code: RefusalCode } }) => void;
  disconnect: (reason: string) => void;
}

/** Keeps one connection open while someone is signed in. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { checkSession } = useAuth();
  const { id: accountId } = useAccount();
  const [socket] = useState(createSocket);
  const [store] = useState(createLiveStore);
  const [state, setState] = useState<ConnectionState>('connecting');
  const [reconnections, setReconnections] = useState(0);

  const reconnect = useCallback(() => {
    if (socket.connected) return;
    setState('reconnecting');
    // Ends the wait for the next attempt, which can take half a minute.
    socket.disconnect().connect();
  }, [socket]);
  const verifySession = useEffectEvent(checkSession);

  useEffect(() => {
    let connections = 0;
    let failures = 0;
    let sessionEnded = false;
    let timer: number | undefined;

    function showTrouble() {
      if (!navigator.onLine || failures > HICCUP_ATTEMPTS) setState('disconnected');
      else setState(connections > 0 ? 'reconnecting' : 'connecting');
    }

    function tryAgainIn(delay: number) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => socket.connect(), delay);
    }

    /** Leaves the page if the session is over. Otherwise the server was wrong to say so. */
    async function handleSessionEnd() {
      if (await verifySession()) tryAgainIn(REFUSED_RETRY_MS);
    }

    const listeners: Partial<ListenerMap> = {
      connect() {
        window.clearTimeout(timer);
        failures = 0;
        sessionEnded = false;
        connections += 1;
        setState('connected');
        if (connections === 1) return;
        setReconnections((count) => count + 1);
        // The account may have been changed on another device in the meantime.
        void verifySession();
      },
      connect_error(error) {
        failures += 1;
        showTrouble();
        // Socket.IO only tries again by itself when the server could not be reached.
        if (error.data?.code === 'unauthorized') void handleSessionEnd();
        else if (error.data) tryAgainIn(REFUSED_RETRY_MS);
      },
      disconnect(reason) {
        store.forgetOnline();
        if (reason === 'io client disconnect') return;
        showTrouble();
        if (reason !== 'io server disconnect') return;
        // Signing out in another tab removes the cookies at about the same time.
        if (sessionEnded) timer = window.setTimeout(() => void handleSessionEnd(), 300);
        else tryAgainIn(1_000 + Math.random() * 2_000);
      },
      'connection:status'({ status }) {
        if (status === 'session-ended') sessionEnded = true;
      },
      'presence:update': ({ people, hasMore }) => store.setOnline(people, hasMore),
      'presence:online': ({ person }) => store.addOnline(person),
      'presence:offline': ({ id }) => store.removeOnline(id),
      'location:changed'({ person }) {
        if (person.id !== accountId) store.setSpot(person);
      },
      'location:removed': ({ id }) => store.removeSpot(id),
    };

    for (const [name, listener] of Object.entries(listeners)) {
      socket.on(name as keyof ListenerMap, listener as never);
    }
    function handleOnline() {
      // A short interruption does not always end the connection.
      if (socket.connected) setState('connected');
      else reconnect();
    }
    const handleOffline = () => setState('disconnected');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    socket.connect();

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      for (const [name, listener] of Object.entries(listeners)) {
        socket.off(name as keyof ListenerMap, listener as never);
      }
      socket.disconnect();
      store.forgetOnline();
    };
  }, [socket, store, accountId, reconnect]);

  const value = useMemo<RealtimeContextValue>(
    () => ({ socket, store, state, reconnections, reconnect }),
    [socket, store, state, reconnections, reconnect],
  );
  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}
