import { useAccount } from '../../hooks/useAuth';
import { useLocationSharing } from '../../hooks/useLocationSharing';
import { Button } from '../ui/Button';
import { LocationStatus } from './LocationStatus';

/** The state of someone's own location, with a way to change it. */
export function LocationCard() {
  const { openDialog } = useLocationSharing();
  const { locationSharing } = useAccount();

  return (
    <section aria-label="Your location" className="rounded-3xl bg-white/5 p-4">
      <LocationStatus>
        <Button
          variant={locationSharing ? 'secondary' : 'primary'}
          className="mt-3.5 h-10 px-4"
          onClick={openDialog}
        >
          {locationSharing ? 'Change' : 'Share my location'}
        </Button>
      </LocationStatus>
    </section>
  );
}
