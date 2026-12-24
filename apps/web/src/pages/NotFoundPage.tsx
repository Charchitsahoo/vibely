import { Link } from 'react-router';
import { Character } from '../components/avatar/Character';
import { buttonStyles } from '../components/ui/button-styles';
import { theo } from '../data/demo-people';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <main className="grid min-h-svh place-items-center px-gutter py-16 text-center">
      <div>
        <Character look={theo.look} emote="wave" className="mx-auto w-40" />
        <h1 className="mt-8 text-title">This street isn't on the map.</h1>
        <p className="mt-4 text-lead text-ink-soft">
          The page may have moved, or the address has a typo.
        </p>
        <Link to="/" className={buttonStyles('primary', 'lg', 'mt-8')}>
          Back to Vibely
        </Link>
      </div>
    </main>
  );
}
