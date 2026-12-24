import { Link } from 'react-router';
import { Logo } from '../ui/Logo';

const EXPLORE_LINKS = [
  { href: '/#home', label: 'Home' },
  { href: '/#features', label: 'Features' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#about', label: 'About' },
];
const LEGAL_LINKS = [
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
];

function LinkList({ title, links }: { title: string; links: typeof EXPLORE_LINKS }) {
  return (
    <nav aria-label={title}>
      <h2 className="font-sans text-[0.9375rem] font-semibold">{title}</h2>
      <ul className="mt-3 -ml-2">
        {links.map(({ href, label }) => {
          const className =
            'inline-block rounded-md px-2 py-1.5 text-ink-soft transition-colors hover:text-ink';
          return (
            <li key={href}>
              {/* The browser itself scrolls to the sections of the landing page. */}
              {href.includes('#') ? (
                <a href={href} className={className}>
                  {label}
                </a>
              ) : (
                <Link to={href} className={className}>
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="relative border-t border-white/8 bg-night-deep px-gutter pt-16 pb-10">
      <div className="mx-auto max-w-page">
        <div className="flex flex-wrap justify-between gap-x-20 gap-y-12">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-ink-soft">
              A real-time social map playground for you and your friends.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-20 gap-y-10">
            <LinkList title="Explore" links={EXPLORE_LINKS} />
            <LinkList title="Legal" links={LEGAL_LINKS} />
          </div>
        </div>
        <p className="mt-14 text-[0.9375rem] text-ink-mute">© {new Date().getFullYear()} Vibely</p>
      </div>
    </footer>
  );
}
