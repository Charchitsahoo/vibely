import { Component, type ReactNode } from 'react';
import { Button } from '../ui/Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

/**
 * Shown instead of an empty page when something breaks. A reload also helps after an update,
 * when an open tab asks for files that no longer exist.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="grid min-h-svh place-items-center px-gutter text-center">
        <div>
          <h1 className="text-title">Something went wrong.</h1>
          <p className="mt-4 text-lead text-ink-soft">
            Your account and messages are safe. Loading the page again usually helps.
          </p>
          <Button size="lg" className="mt-8" onClick={() => window.location.reload()}>
            Reload the page
          </Button>
        </div>
      </main>
    );
  }
}
