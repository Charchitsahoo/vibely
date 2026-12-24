import type { DemoPerson } from '../../data/demo-people';
import type { Mood } from '../../types/avatar';
import { cn } from '../../utils/cn';
import { AvatarFace } from './AvatarFace';
import { PinFrame } from './PinFrame';

interface AvatarPinProps {
  person: DemoPerson;
  mood?: Mood;
  online?: boolean;
  className?: string;
}

/** Map marker: a portrait with a pointer and a presence dot. */
export function AvatarPin({ person, mood, online = true, className }: AvatarPinProps) {
  return (
    <PinFrame className={className}>
      <AvatarFace look={person.look} backdrop={person.backdrop} mood={mood} className="size-full" />
      <span
        className={cn(
          'absolute top-[2%] right-[2%] size-[25%] rounded-full border-[0.18em] border-white',
          online ? 'bg-online' : 'bg-ink-mute',
        )}
      />
    </PinFrame>
  );
}
