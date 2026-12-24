import { useId } from 'react';
import type { Visibility } from '../../types/account';
import { cn } from '../../utils/cn';
import { ChoiceGroup } from '../ui/ChoiceGroup';

const OPTIONS: ReadonlyArray<{ value: Visibility; label: string }> = [
  { value: 'public', label: 'Everyone' },
  { value: 'friends', label: 'Friends' },
  { value: 'hidden', label: 'Nobody' },
];

const NOTES: Record<Visibility, string> = {
  public:
    'Anyone on Vibely can find you, see when you are online, and your spot while you share it.',
  friends:
    'Only your friends can find you, see when you are online, and your spot while you share it.',
  hidden: 'Nobody can find you, see your spot or see when you are online.',
};

interface AudienceChoiceProps {
  value: Visibility;
  onChange: (value: Visibility) => void;
}

/** Decides who can see someone, both on the map and in search. */
export function AudienceChoice({ value, onChange }: AudienceChoiceProps) {
  const id = useId();

  return (
    <div>
      <ChoiceGroup
        legend="Who can see you"
        options={OPTIONS}
        value={value}
        onChange={onChange}
        describedBy={id}
      />
      {/* The notes lie on top of each other, so nothing moves when the choice changes. */}
      <div id={id} className="mt-3 grid text-[0.9375rem] text-ink-soft">
        {OPTIONS.map((option) => (
          <p
            key={option.value}
            className={cn('col-start-1 row-start-1', option.value !== value && 'invisible')}
          >
            {NOTES[option.value]}
          </p>
        ))}
      </div>
    </div>
  );
}
