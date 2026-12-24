import { useRef, useState } from 'react';
import { useDismiss } from '../../hooks/useDismiss';
import { useTask } from '../../hooks/useTask';
import { doAction } from '../../services/social';
import { FLOATING } from '../map/floating';
import { IconButton } from '../ui/IconButton';
import { ACTIONS } from './social-items';

/** Lets your own avatar do something that everyone who can see you gets to see. */
export function ActionMenu() {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const { busy, problem, run } = useTask();
  useDismiss(ref, open, () => setOpen(false));

  return (
    <div ref={ref} className="relative">
      <IconButton
        icon="smile"
        label="Move your avatar"
        aria-expanded={open}
        className={FLOATING}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          role="group"
          aria-label="Move your avatar"
          className="absolute bottom-[calc(100%+0.75rem)] left-0 z-20 grid w-40 gap-1 rounded-3xl border border-white/10 bg-surface p-2 shadow-float"
        >
          {ACTIONS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              onClick={() => void run(() => doAction(id))}
              className="h-11 rounded-2xl px-4 text-left font-semibold hover:bg-white/8"
            >
              {label}
            </button>
          ))}
          {problem && (
            <p role="alert" className="px-4 py-2 text-sm text-danger">
              {problem}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
