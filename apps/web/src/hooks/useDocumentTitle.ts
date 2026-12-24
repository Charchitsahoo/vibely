import { useEffect } from 'react';

const DEFAULT_TITLE = 'Vibely | Your world. Your people. Your vibe.';

/** Names the browser tab after the current page. */
export function useDocumentTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} | Vibely` : DEFAULT_TITLE;
  }, [title]);
}
