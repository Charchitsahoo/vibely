import { useId } from 'react';
import { cn } from '../../utils/cn';

interface ChoiceGroupProps<T extends string> {
  legend: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  describedBy?: string;
}

/** A row of options of which exactly one is selected. */
export function ChoiceGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
  describedBy,
}: ChoiceGroupProps<T>) {
  const name = useId();

  return (
    <fieldset aria-describedby={describedBy}>
      <legend className="pb-3 font-semibold">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-surface-raised p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'grid h-11 cursor-pointer place-items-center rounded-full font-semibold transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-azure-soft',
              option.value === value ? 'bg-violet text-white' : 'text-ink-soft hover:text-ink',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
