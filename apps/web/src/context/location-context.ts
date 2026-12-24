import { createContext } from 'react';
import type { Visibility } from '../types/account';

export interface LocationContextValue {
  /** locating: waiting for the browser. saving: waiting for the API. */
  activity: 'locating' | 'saving' | null;
  /** Why the last change did not work, in words for people. */
  problem: string | null;
  /** The chosen audience, also while it is still being saved. */
  audience: Visibility;
  /** Explains sharing, or offers its settings when it is already on. */
  openDialog: () => void;
  /** Asks the browser for a position and shares a spot near it. */
  share: (visibility?: Visibility) => Promise<boolean>;
  setAudience: (visibility: Visibility) => Promise<boolean>;
  /** Turns sharing off and erases the spot. */
  stop: () => Promise<boolean>;
}

export const LocationContext = createContext<LocationContextValue | null>(null);
