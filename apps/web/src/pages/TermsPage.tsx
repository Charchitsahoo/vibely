import { TextPage } from '../components/layout/TextPage';

export function TermsPage() {
  return (
    <TextPage
      name="Terms"
      title="No terms to agree to yet"
      lead="Vibely is still being built and has not opened to the public. The terms of use will be published on this page before it does."
    >
      {/* The build creates the list, so there is nothing to link to during development. */}
      {import.meta.env.PROD && (
        <p className="mt-10 text-ink-soft">
          Vibely includes open-source software.{' '}
          <a
            href="/licenses.txt"
            className="text-violet-soft underline underline-offset-4 hover:text-ink"
          >
            Read the licences
          </a>
          .
        </p>
      )}
    </TextPage>
  );
}
