import { useState } from 'react';
import type { Account } from '../../types/account';
import { cn } from '../../utils/cn';

/** Behind initials, so that people without a photo are easier to tell apart. */
const COLORS = ['bg-violet', 'bg-azure', 'bg-violet-deep', 'bg-indigo'];

function pickColor(name: string) {
  const sum = Array.from(name).reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return COLORS[sum % COLORS.length];
}

interface AccountAvatarProps {
  user: Pick<Account, 'avatar' | 'displayName'>;
  /** A circle, or a tile that takes all the space it gets. */
  shape?: 'circle' | 'tile';
  className?: string;
}

/** Someone's Google photo, or their initial when there is no photo to show. */
export function AccountAvatar({ user, shape = 'circle', className }: AccountAvatarProps) {
  const [brokenPhoto, setBrokenPhoto] = useState<string>();
  const hasPhoto = user.avatar !== '' && user.avatar !== brokenPhoto;
  const [initial = '?'] = user.displayName.trim();

  return (
    <span
      className={cn(
        '@container grid place-items-center overflow-hidden text-white',
        pickColor(user.displayName),
        shape === 'circle' ? 'aspect-square shrink-0 rounded-full' : 'min-h-0',
        className,
      )}
      aria-hidden="true"
    >
      {hasPhoto ? (
        <img
          src={user.avatar}
          alt=""
          // Google does not serve photos to requests that carry a referrer.
          referrerPolicy="no-referrer"
          onError={() => setBrokenPhoto(user.avatar)}
          className="size-full object-cover"
        />
      ) : (
        <span className="font-display text-[46cqw] leading-none font-bold">
          {initial.toUpperCase()}
        </span>
      )}
    </span>
  );
}
