import { AnimatePresence } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { usePageVisible } from '../../hooks/usePageVisible';
import { useSocketEvent } from '../../hooks/useSocket';
import type { Notification } from '../../types/social';
import { AccountAvatar } from '../account/AccountAvatar';
import { describeNotification } from './social-items';

const VISIBLE_MS = 5_000;
const LIMIT = 3;

/** Short messages about what has just arrived, on every page. */
export function Toasts() {
  const [toasts, setToasts] = useState<Notification[]>([]);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const pageVisible = usePageVisible();

  const close = (id: string) => setToasts((all) => all.filter((toast) => toast.id !== id));

  useSocketEvent('notification:new', ({ notification }) => {
    const { id, kind, person } = notification;
    // No need to announce a message that is already on screen.
    if (kind === 'message' && pageVisible && pathname === `/messages/${person.id}`) return;
    setToasts((all) => [...all.filter((toast) => toast.id !== id), notification].slice(-LIMIT));
    window.setTimeout(close, VISIBLE_MS, id);
  });

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-3 z-50 grid justify-items-center gap-2 px-3"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const { text, image, to } = describeNotification(toast);
          return (
            <m.button
              key={toast.id}
              type="button"
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              onClick={() => {
                close(toast.id);
                if (to) void navigate(to);
              }}
              className="pointer-events-auto flex max-w-full items-center gap-3 rounded-3xl border border-white/12 bg-surface-raised py-2.5 pr-5 pl-3 text-left shadow-float"
            >
              {image ? (
                <m.img
                  src={image}
                  alt=""
                  className="size-12"
                  initial={{ scale: 0, rotate: -40 }}
                  animate={{ scale: [0, 1.35, 1], rotate: [-40, 12, 0] }}
                  transition={{ duration: 0.7 }}
                />
              ) : (
                <AccountAvatar user={toast.person} className="w-10" />
              )}
              <span className="min-w-0 text-[0.9375rem]">
                <strong className="font-semibold wrap-anywhere">{toast.person.displayName}</strong>{' '}
                {text}
              </span>
            </m.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
