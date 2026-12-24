const KEY = 'vibely_live';

/**
 * Remembers that this tab was live, so that reloading the page does not end it. The note
 * disappears with the tab. Storage can be blocked, and then a reload ends it after all.
 */
export function rememberLive(accountId: string | null): void {
  try {
    if (accountId) sessionStorage.setItem(KEY, accountId);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Nothing depends on it.
  }
}

export function wasLive(accountId: string): boolean {
  try {
    return sessionStorage.getItem(KEY) === accountId;
  } catch {
    return false;
  }
}
