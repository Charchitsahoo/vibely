import type { ReactNode } from 'react';
import { useAccount } from '../../hooks/useAuth';
import type { Tracking } from '../../hooks/useLiveLocation';
import { useLocationSharing } from '../../hooks/useLocationSharing';
import type { Account, Visibility } from '../../types/account';
import { cn } from '../../utils/cn';
import { formatDaysAgo, getDaysSince } from '../../utils/format';
import { Icon } from '../ui/Icon';

interface Status {
  title: string;
  text: string;
  visible: boolean;
}

const TRACKING_NOTES: Record<Exclude<Tracking, 'off'>, string> = {
  live: 'It follows this device while Vibely is open.',
  searching: "This device can't find its position at the moment.",
};

function getStatus(
  { locationSharing, location }: Account,
  audience: Visibility,
  tracking: Tracking,
): Status {
  if (!locationSharing) {
    return {
      title: "You're not on the map",
      text: 'Your location is off, and Vibely has no record of it.',
      visible: false,
    };
  }
  if (!location) {
    return {
      title: "You're not on the map yet",
      text: "Sharing is on, but your spot hasn't been saved.",
      visible: false,
    };
  }
  const updated =
    tracking === 'off'
      ? `Updated ${formatDaysAgo(getDaysSince(location.updatedAt))}.`
      : TRACKING_NOTES[tracking];
  switch (audience) {
    case 'public':
      return {
        title: "You're on the map",
        text: `Everyone can see your spot. ${updated}`,
        visible: true,
      };
    case 'friends':
      return {
        title: 'Nobody can see you yet',
        text: `Your spot is for friends only, and friend lists don't exist yet. ${updated}`,
        visible: false,
      };
    case 'hidden':
      return {
        title: "You're hidden",
        text: `Nobody can see your spot. ${updated}`,
        visible: false,
      };
  }
}

/** Says in one glance whether other people can see where someone is. */
export function LocationStatus({ children }: { children?: ReactNode }) {
  const { audience, tracking } = useLocationSharing();
  const { title, text, visible } = getStatus(useAccount(), audience, tracking);

  return (
    <div className="flex gap-3.5">
      <span
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-full',
          visible ? 'bg-violet text-white' : 'bg-white/8 text-ink-soft',
        )}
      >
        <Icon name={visible ? 'eye' : 'eye-off'} />
      </span>
      <div className="min-w-0 grow">
        <p className="font-semibold">{title}</p>
        <p className="text-[0.9375rem] text-ink-soft">{text}</p>
        {children}
      </div>
    </div>
  );
}
