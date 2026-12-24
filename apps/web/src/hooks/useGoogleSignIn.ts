import { type MouseEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { checkApi, GOOGLE_SIGN_IN_URL } from '../services/auth';

/** Opens Google from a link and reports whether that is still in progress. */
export function useGoogleSignIn() {
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    // The back button can restore the page exactly as it was left.
    const reset = () => setOpening(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  async function open() {
    setOpening(true);
    try {
      // Leaving for an API that is down would end on the browser's own error page.
      await checkApi();
      window.location.assign(GOOGLE_SIGN_IN_URL);
    } catch {
      setOpening(false);
      await navigate('/sign-in?error=unavailable');
    }
  }

  function handleClick(event: MouseEvent) {
    // Leave new tabs and windows to the browser.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!opening) void open();
  }

  return { opening, handleClick };
}
