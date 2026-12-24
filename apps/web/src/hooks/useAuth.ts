import { use } from 'react';
import { AuthContext } from '../context/auth-context';
import type { Account } from '../types/account';

export function useAuth() {
  const auth = use(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider above it');
  return auth;
}

/** The signed-in person. Only for pages behind RequireAuth. */
export function useAccount(): Account {
  const { user } = useAuth().session;
  if (!user) throw new Error('useAccount needs a signed-in person');
  return user;
}
