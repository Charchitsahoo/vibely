import { useState } from 'react';
import type { Account } from '../../types/account';
import { cn } from '../../utils/cn';

interface AccountAvatarProps {
  user: Pick<Account, 'avatar' | 'displayName'>;
  className?: string;
}

/** Someone's Google photo, or their initial when there is no photo to show. */
export function AccountAvatar({ user, className }: AccountAvatarProps) {
  const [brokenPhoto, setBrokenPhoto] = useState<string>();
  const hasPhoto = user.avatar !== '' && user.avatar !== brokenPhoto;
  const [initial = '?'] = user.displayName.trim();

  return (
    <span
      className={cn(
        '@container grid aspect-square shrink-0 place-items-center overflow-hidden rounded-full bg-violet text-white',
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
