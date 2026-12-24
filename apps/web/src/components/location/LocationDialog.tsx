import { useEffect, useId, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAuth';
import { useLocationSharing } from '../../hooks/useLocationSharing';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { Notice } from '../ui/Notice';
import { Spinner } from '../ui/Spinner';
import { AudienceChoice } from './AudienceChoice';
import { LocationStatus } from './LocationStatus';
import { SharingControls } from './SharingControls';

interface LocationDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Explains sharing before the browser asks for permission, and changes it afterwards. */
export function LocationDialog({ open, onClose }: LocationDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // Only the backdrop belongs to the dialog itself. Everything else is inside it.
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-full max-w-lg rounded-tile border border-white/10 bg-surface text-ink shadow-float backdrop:bg-night-deep/75 backdrop:backdrop-blur-sm max-sm:mb-0 max-sm:max-w-none max-sm:rounded-b-none"
    >
      {open && <DialogContent titleId={titleId} onClose={onClose} />}
    </dialog>
  );
}

function DialogContent({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  const { locationSharing } = useAccount();
  // Stays the same until the dialog closes, although sharing may change in between.
  const [isSettings] = useState(locationSharing);

  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-heading">
          {isSettings ? 'Your spot on the map' : 'Put yourself on the map?'}
        </h2>
        <IconButton icon="close" label="Close" className="-mt-2 -mr-2" onClick={onClose} />
      </div>
      {isSettings ? <SharingSettings onDone={onClose} /> : <SharingInvitation onDone={onClose} />}
    </div>
  );
}

const PROMISES: ReadonlyArray<{ icon: IconName; text: string }> = [
  {
    icon: 'pin',
    text: "People see a spot up to 2 km away from you. Your exact position isn't saved.",
  },
  {
    icon: 'locate',
    text: 'Your spot follows you while Vibely is open. After you close it, the last spot stays.',
  },
  { icon: 'eye-off', text: 'You can stop at any time, which erases your spot.' },
];

function SharingInvitation({ onDone }: { onDone: () => void }) {
  const { activity, audience, problem, share } = useLocationSharing();
  const [choice, setChoice] = useState(audience);

  async function handleShare() {
    if (await share(choice)) onDone();
  }

  return (
    <>
      <ul className="mt-5 grid gap-3.5">
        {PROMISES.map(({ icon, text }) => (
          <li key={icon} className="flex gap-3 text-ink-soft">
            <Icon name={icon} className="mt-0.5 size-5 shrink-0 text-violet-bright" />
            {text}
          </li>
        ))}
      </ul>
      <div className="mt-7">
        <AudienceChoice value={choice} onChange={setChoice} />
      </div>
      {problem && (
        <Notice tone="problem" className="mt-4">
          {problem}
        </Notice>
      )}
      <Button
        size="lg"
        className="mt-5 w-full"
        disabled={activity !== null}
        onClick={() => void handleShare()}
      >
        {activity && <Spinner />}
        {activity === 'locating' && 'Waiting for your browser'}
        {activity === 'saving' && 'Saving your spot'}
        {activity === null && 'Share my location'}
      </Button>
    </>
  );
}

function SharingSettings({ onDone }: { onDone: () => void }) {
  const { audience, problem, setAudience } = useLocationSharing();

  return (
    <div className="mt-5 grid gap-6">
      <LocationStatus />
      <AudienceChoice value={audience} onChange={(value) => void setAudience(value)} />
      {problem && <Notice tone="problem">{problem}</Notice>}
      <SharingControls onStop={onDone} />
    </div>
  );
}
