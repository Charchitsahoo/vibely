import * as m from 'framer-motion/m';
import { cn } from '../../utils/cn';

const DRIFT = [
  { x: 0, rotate: -6, delay: 0, scale: 1 },
  { x: -26, rotate: -18, delay: 0.22, scale: 0.72 },
  { x: 28, rotate: 16, delay: 0.4, scale: 0.82 },
  { x: -14, rotate: 10, delay: 0.62, scale: 0.6 },
  { x: 18, rotate: -12, delay: 0.8, scale: 0.68 },
] as const;

interface ReactionBurstProps {
  src: string;
  count?: 1 | 2 | 3 | 4 | 5;
  /** Distance the icons rise, in pixels. */
  rise?: number;
  /** Positions the burst and sets the icon size. */
  className?: string;
  onDone?: () => void;
}

/** Reaction icons that float up from an avatar and fade out. */
export function ReactionBurst({
  src,
  count = 3,
  rise = 96,
  className,
  onDone,
}: ReactionBurstProps) {
  return (
    <span className={cn('pointer-events-none absolute', className)} aria-hidden="true">
      {DRIFT.slice(0, count).map((drift, index) => (
        <m.img
          key={drift.delay}
          src={src}
          alt=""
          className="absolute inset-0 size-full"
          initial={{ opacity: 0, x: 0, y: 14, scale: 0.3, rotate: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: [0, drift.x * 0.6, drift.x],
            y: [14, -rise * 0.45, -rise],
            scale: [0.3, drift.scale * 1.12, drift.scale],
            rotate: drift.rotate,
          }}
          transition={{ duration: 1.7, delay: drift.delay, ease: 'easeOut' }}
          onAnimationComplete={index === count - 1 ? onDone : undefined}
        />
      ))}
    </span>
  );
}
