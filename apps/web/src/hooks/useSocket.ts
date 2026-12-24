import { use, useEffect, useEffectEvent } from 'react';
import { RealtimeContext } from '../context/realtime-context';
import type { ServerToClientEvents } from '../types/realtime';

/** The one connection of this tab. */
export function useSocket() {
  const realtime = use(RealtimeContext);
  if (!realtime) throw new Error('useSocket needs a RealtimeProvider above it');
  return realtime;
}

/** Listens for as long as the component is on the page, across reconnections. */
export function useSocketEvent<Name extends keyof ServerToClientEvents>(
  name: Name,
  listener: ServerToClientEvents[Name],
): void {
  const { socket } = useSocket();
  const handle = useEffectEvent((...args: unknown[]) => {
    (listener as (...args: unknown[]) => void)(...args);
  });

  useEffect(() => {
    const listen = ((...args: unknown[]) => handle(...args)) as never;
    socket.on(name, listen);
    return () => void socket.off(name, listen);
  }, [socket, name]);
}
