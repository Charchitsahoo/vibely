import { AnimatePresence } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useEffect, useState } from 'react';
import type { Expression } from '../../data/expressions';
import { type PreviewFriend, YOU } from '../../data/preview-map';
import { EASE_SOFT } from '../../utils/motion';
import { ReactionBurst } from '../avatar/ReactionBurst';

export interface Delivery {
  key: number;
  kind: 'reaction' | 'gift';
  item: Expression;
  friend: PreviewFriend;
}

/** Flies a gift across the map, or lets a reaction burst above the friend straight away. */
export function DeliveryEffect({
  delivery: { kind, item, friend },
  onGiftLanded,
}: {
  delivery: Delivery;
  onGiftLanded: () => void;
}) {
  const [landed, setLanded] = useState(kind === 'reaction');

  return (
    <>
      {!landed && (
        // The wrapper is as large as the map, so percentages move the gift in map space.
        <m.div
          className="pointer-events-none absolute inset-0 z-20"
          initial={{ x: `${YOU.x}%`, y: `${YOU.y}%` }}
          animate={{
            x: [`${YOU.x}%`, `${friend.x}%`],
            y: [`${YOU.y}%`, `${Math.min(YOU.y, friend.y) - 14}%`, `${friend.y - 7}%`],
          }}
          transition={{ duration: 1.05, ease: 'easeInOut' }}
          onAnimationComplete={() => {
            setLanded(true);
            onGiftLanded();
          }}
        >
          <m.img
            src={item.src}
            alt=""
            className="absolute -top-8 -left-8 size-16 drop-shadow-xl"
            initial={{ scale: 0.2, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.6, ease: EASE_SOFT }}
          />
        </m.div>
      )}
      {landed && (
        <span
          className="absolute z-20"
          style={{ left: `${friend.x}%`, top: `calc(${friend.y}% - 6.5rem)` }}
        >
          <ReactionBurst
            src={item.src}
            count={kind === 'gift' ? 3 : 5}
            className="size-10 -translate-x-1/2"
          />
        </span>
      )}
    </>
  );
}

export function DeliveryToast({ delivery }: { delivery: Delivery | null }) {
  const [expiredKey, setExpiredKey] = useState<number>();
  const visible = delivery && delivery.key !== expiredKey ? delivery : null;

  useEffect(() => {
    if (!delivery) return;
    const timer = window.setTimeout(() => setExpiredKey(delivery.key), 3200);
    return () => window.clearTimeout(timer);
  }, [delivery]);

  return (
    <div role="status">
      <AnimatePresence mode="popLayout">
        {visible && (
          <m.p
            key={visible.key}
            className="flex items-center gap-2.5 rounded-full border border-white/10 bg-night/85 py-2 pr-5 pl-3 text-sm font-medium shadow-float"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: EASE_SOFT }}
          >
            <img src={visible.item.src} alt="" className="size-6" />
            {visible.item.label} sent to {visible.friend.name}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  );
}
