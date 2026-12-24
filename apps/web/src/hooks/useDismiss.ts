import { type RefObject, useEffect, useEffectEvent } from 'react';

/** Closes something that is open when people press Escape or click outside of it. */
export function useDismiss(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onDismiss: () => void,
): void {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    if (!open) return;

    function handlePress(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) dismiss();
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss();
    }

    document.addEventListener('pointerdown', handlePress);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePress);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, ref]);
}
