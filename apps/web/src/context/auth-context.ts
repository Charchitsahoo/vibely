import { createContext } from 'react';
import type { Account, EditableProfile } from '../types/account';

export type Session =
  | { status: 'signed-in'; user: Account }
  /**
   * checking: waiting for the API. expired: a session ended without signing out.
   * unreachable: the API did not answer, so nobody knows yet.
   */
  | { status: 'checking' | 'signed-out' | 'expired' | 'unreachable'; user: null };

export interface AuthContextValue {
  session: Session;
  /** Asks the API again after a failed check. */
  retry: () => void;
  signOut: () => Promise<void>;
  saveProfile: (changes: Partial<EditableProfile>) => Promise<Account>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
