import { Button } from './Button';

interface LoadProblemProps {
  message: string;
  onRetry: () => void;
}

/** Shown instead of content that could not be loaded. */
export function LoadProblem({ message, onRetry }: LoadProblemProps) {
  return (
    <div role="alert" className="rounded-field bg-danger/10 p-4">
      <p className="text-[0.9375rem]">{message}</p>
      <Button variant="secondary" className="mt-3 h-10 px-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
