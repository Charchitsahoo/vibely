import { useSocket } from '../../hooks/useSocket';
import type { ConnectionState } from '../../types/realtime';
import { cn } from '../../utils/cn';

const LABELS: Record<ConnectionState, string> = {
  connecting: 'Connecting',
  connected: 'Connected',
  reconnecting: 'Reconnecting',
  disconnected: 'Disconnected',
};

const DOTS: Record<ConnectionState, string> = {
  connecting: 'bg-away motion-safe:animate-pulse',
  connected: 'bg-online',
  reconnecting: 'bg-away motion-safe:animate-pulse',
  disconnected: 'bg-danger',
};

/** Whether this tab gets live updates, with a way to try again when it does not. */
export function ConnectionStatus({ className }: { className?: string }) {
  const { state, reconnect } = useSocket();

  return (
    <div className={cn('flex items-center gap-2.5 text-sm text-ink-soft', className)}>
      <span className={cn('size-2 shrink-0 rounded-full', DOTS[state])} aria-hidden="true" />
      <span role="status">{LABELS[state]}</span>
      {state === 'disconnected' && (
        <button
          type="button"
          onClick={reconnect}
          className="rounded font-semibold text-violet-soft underline underline-offset-4 hover:text-ink"
        >
          Try again
        </button>
      )}
    </div>
  );
}
