import type { Transition } from 'framer-motion';

export const EASE_SOFT = [0.22, 1, 0.36, 1] as const;

export const SPRING_POP: Transition = { type: 'spring', stiffness: 380, damping: 20 };
