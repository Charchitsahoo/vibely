import { createContext } from 'react';
import type { Coordinates } from '../../types/person';

/** Moves the map just far enough to show a spot that is off screen or below a panel. */
export const RevealContext = createContext<(spot: Coordinates) => void>(() => undefined);
