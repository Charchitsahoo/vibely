import { createContext } from 'react';
import type { Account } from '../types/account';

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
  /** Passes on the result of a request, and notices when it shows that the session ended. */
  authorize: <T>(request: Promise<T>) => Promise<T>;
  /** Shows the account that a request returns after changing it. */
  updateAccount: (request: Promise<Account>) => Promise<Account>;
  /** Shows changes that were already made elsewhere. */
  mergeAccount: (changes: Partial<Account>) => void;
  /** Loads the account again. Returns false when the session has ended. */
  checkSession: () => Promise<boolean>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
