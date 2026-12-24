import type { Account, EditableProfile } from '../types/account';
import { callApi } from './api';

/** Starts signing in with Google. The API creates an account on the first visit. */
export const GOOGLE_SIGN_IN_URL = '/api/auth/google';

/**
 * The ID of the account that is probably signed in. The API sets this cookie next to the
 * real session cookie, which scripts cannot read. It proves nothing by itself, but shows
 * when there is no need to ask the API.
 */
export function getAccountHint(): string | undefined {
  return /(?:^|; )vibely_signed_in=([^;]+)/.exec(document.cookie)?.[1];
}

/** Fails when the API cannot be reached, for example while a sleeping server wakes up. */
export async function checkApi(): Promise<void> {
  await callApi('/health');
}

export async function fetchAccount(signal?: AbortSignal): Promise<Account> {
  const { user } = await callApi<{ user: Account }>('/auth/me', { signal });
  return user;
}

export async function updateProfile(changes: Partial<EditableProfile>): Promise<Account> {
  const { user } = await callApi<{ user: Account }>('/users/profile', {
    method: 'PATCH',
    body: changes,
  });
  return user;
}

export async function endSession(): Promise<void> {
  await callApi('/auth/logout', { method: 'POST' });
}
