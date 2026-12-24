import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/** Starts new pages at the top. Going back keeps the position the browser remembers. */
export function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, navigationType]);

  return null;
}
