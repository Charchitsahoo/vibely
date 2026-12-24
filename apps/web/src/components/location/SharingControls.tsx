import { useLocationSharing } from '../../hooks/useLocationSharing';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';

/** What people can do with their spot while they are sharing it. */
export function SharingControls({ onStop }: { onStop?: () => void }) {
  const { activity, share, stop, tracking } = useLocationSharing();
  const busy = activity !== null;

  async function handleStop() {
    if (await stop()) onStop?.();
  }

  return (
    <div className="flex flex-wrap gap-3">
      {tracking === 'off' && (
        <Button disabled={busy} onClick={() => void share()}>
          {activity === 'locating' && <Spinner />}
          {activity === 'locating' ? 'Finding your spot' : 'Share live again'}
        </Button>
      )}
      <Button variant="secondary" disabled={busy} onClick={() => void handleStop()}>
        Stop sharing
      </Button>
    </div>
  );
}
