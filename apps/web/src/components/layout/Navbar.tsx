import { AnimatePresence } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useActiveSection } from '../../hooks/useActiveSection';
import { useAuth } from '../../hooks/useAuth';
import { useScrolledPast } from '../../hooks/useScrolledPast';
import { cn } from '../../utils/cn';
import { EASE_SOFT } from '../../utils/motion';
import { AccountAvatar } from '../account/AccountAvatar';
import { GoogleSignInLink } from '../auth/GoogleSignInLink';
import { StartLink } from '../auth/StartLink';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';

const LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'about', label: 'About' },
] as const;
const SECTION_IDS = LINKS.map((link) => link.id);

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const scrolled = useScrolledPast(16);
  const activeId = useActiveSection(SECTION_IDS);
  const { status, user } = useAuth().session;

  useEffect(() => {
    if (!menuOpen) return;

    const desktop = window.matchMedia('(width >= 64rem)');
    const close = () => setMenuOpen(false);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      toggleRef.current?.focus();
    };

    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', closeOnEscape);
    desktop.addEventListener('change', close);
    return () => {
      document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', closeOnEscape);
      desktop.removeEventListener('change', close);
    };
  }, [menuOpen]);

  return (
    <header
      className="fixed inset-x-0 top-0 z-50"
      onBlur={(event) => {
        // The open menu covers the page, so close it when focus moves on.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setMenuOpen(false);
        }
      }}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-night to-transparent transition-opacity duration-300',
          scrolled && 'opacity-0',
        )}
      />
      <div
        className={cn(
          'relative z-10 border-b px-gutter transition-colors duration-300',
          menuOpen
            ? 'border-transparent bg-night'
            : scrolled
              ? 'border-white/8 bg-night/75 backdrop-blur-xl'
              : 'border-transparent',
        )}
      >
        <div className="mx-auto flex h-[4.5rem] max-w-page items-center justify-between gap-6">
          <a href="#home" aria-label="Vibely home" className="rounded-lg">
            <Logo />
          </a>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex gap-1">
              {LINKS.map(({ id, label }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={activeId === id ? 'location' : undefined}
                    className={cn(
                      'group/link relative block rounded-full px-4 py-2 font-medium transition-colors duration-300 hover:text-ink',
                      activeId === id ? 'text-ink' : 'text-ink-soft',
                    )}
                  >
                    {label}
                    <span
                      className={cn(
                        'absolute bottom-0 left-1/2 size-1.5 -translate-x-1/2 rounded-full transition duration-300 ease-bounce',
                        activeId === id
                          ? 'bg-online'
                          : 'scale-0 bg-violet-bright group-hover/link:scale-100',
                      )}
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div
            className={cn(
              'hidden items-center gap-2 transition-opacity duration-300 lg:flex',
              // Wait for the answer instead of briefly showing the wrong buttons.
              status === 'checking' && 'invisible opacity-0',
            )}
          >
            {user ? (
              <Link to="/profile" aria-label="Your profile" className="mr-2 rounded-full">
                <AccountAvatar user={user} className="w-10" />
              </Link>
            ) : (
              <GoogleSignInLink variant="ghost">Sign In</GoogleSignInLink>
            )}
            <StartLink />
          </div>

          <button
            ref={toggleRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="-mr-2 grid size-11 place-items-center rounded-full transition-colors hover:bg-white/8 lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} className="size-6" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <m.div
            id="mobile-menu"
            className="fixed inset-0 flex flex-col overflow-y-auto bg-night px-gutter pt-28 pb-10 lg:hidden"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16, transition: { duration: 0.2 } }}
            transition={{ duration: 0.35, ease: EASE_SOFT }}
          >
            <nav aria-label="Main">
              <ul>
                {LINKS.map(({ id, label }, index) => (
                  <m.li
                    key={id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.06 + index * 0.05, duration: 0.4, ease: EASE_SOFT }}
                  >
                    <a
                      href={`#${id}`}
                      className="block py-3 font-display text-4xl font-bold tracking-[-0.03em]"
                      onClick={() => setMenuOpen(false)}
                    >
                      {label}
                    </a>
                  </m.li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto grid gap-3 pt-10">
              <StartLink size="lg" />
              {!user && (
                <GoogleSignInLink variant="secondary" size="lg">
                  Sign In
                </GoogleSignInLink>
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
