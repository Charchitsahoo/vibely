import { cn } from '../../utils/cn';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Id of the text that names the switch. */
  labelledBy: string;
  describedBy?: string;
}

export function Switch({ checked, onChange, labelledBy, describedBy }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClick={() => onChange(!checked)}
      className={cn(
        // The invisible edge makes it easier to hit with a finger.
        'relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 before:absolute before:-inset-1.5',
        checked ? 'bg-violet' : 'bg-surface-high',
      )}
    >
      <span
        className={cn(
          'absolute top-1 left-1 size-6 rounded-full bg-white transition-transform duration-300 ease-bounce',
          checked && 'translate-x-6',
        )}
      />
    </button>
  );
}
