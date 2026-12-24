import { createContext } from 'react';
import type { Tracking } from '../hooks/useLiveLocation';
import type { Visibility } from '../types/account';

export interface LocationContextValue {
  /** locating: waiting for the browser. saving: waiting for the API. */
  activity: 'locating' | 'saving' | null;
  /** Why the last change did not work, in words for people. */
  problem: string | null;
  /** The chosen audience, also while it is still being saved. */
  audience: Visibility;
  /** Whether the spot follows this device. */
  tracking: Tracking;
  /** How often someone has started sharing from here, which is when to show the spot. */
  shares: number;
  /** Explains sharing, or offers its settings when it is already on. */
  openDialog: () => void;
  /** Asks the browser for the position, and lets a spot near it follow this device. */
  share: (visibility?: Visibility) => Promise<boolean>;
  setAudience: (visibility: Visibility) => Promise<boolean>;
  /** Stops following this device at once, turns sharing off and erases the spot. */
  stop: () => Promise<boolean>;
}

export const LocationContext = createContext<LocationContextValue | null>(null);
