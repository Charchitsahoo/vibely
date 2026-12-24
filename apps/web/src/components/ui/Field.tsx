import { type ReactNode, useId } from 'react';
import { cn } from '../../utils/cn';

interface ControlProps {
  id: string;
  className: string;
  'aria-describedby': string | undefined;
  'aria-invalid': boolean;
}

interface FieldProps {
  label: string;
  hint?: ReactNode;
  /** Replaces the hint when the value was not accepted. */
  error?: string;
  /** Short text opposite the label, such as a character count. */
  aside?: ReactNode;
  children: (control: ControlProps) => ReactNode;
}

/** Connects a text control to its label, hint and error message. */
export function Field({ label, hint, error, aside, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {aside && <span className="text-sm text-ink-mute tabular-nums">{aside}</span>}
      </div>
      {children({
        id,
        className:
          'w-full rounded-field border border-white/14 bg-night/60 px-4 py-3 transition-colors duration-300 placeholder:text-ink-mute hover:border-white/28 aria-invalid:border-danger',
        'aria-describedby': note ? noteId : undefined,
        'aria-invalid': Boolean(error),
      })}
      {note && (
        <p
          id={noteId}
          className={cn('mt-2 text-[0.9375rem]', error ? 'text-danger' : 'text-ink-mute')}
        >
          {note}
        </p>
      )}
    </div>
  );
}
