import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { Logo } from '../ui/Logo';
import { Footer } from './Footer';

interface TextPageProps {
  /** Name of the browser tab. */
  name: string;
  title: string;
  lead: ReactNode;
  children?: ReactNode;
}

/** Simple page for longer pieces of text. */
export function TextPage({ name, title, lead, children }: TextPageProps) {
  useDocumentTitle(name);

  return (
    <div className="flex min-h-svh flex-col">
      <header className="px-gutter">
        <div className="mx-auto flex h-[4.5rem] max-w-page items-center">
          <Link to="/" aria-label="Vibely home" className="rounded-lg">
            <Logo />
          </Link>
        </div>
      </header>
      <main className="grow px-gutter pt-14 pb-section lg:pt-20">
        <div className="mx-auto max-w-page">
          <h1 className="max-w-3xl text-title">{title}</h1>
          <p className="mt-5 max-w-2xl text-lead text-ink-soft">{lead}</p>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
