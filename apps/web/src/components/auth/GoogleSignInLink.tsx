import type { ReactNode } from 'react';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn';
import { GOOGLE_SIGN_IN_URL } from '../../services/auth';
import type { ButtonSize, ButtonVariant } from '../ui/button-styles';
import { ButtonLink } from '../ui/Button';
import { Spinner } from '../ui/Spinner';

export interface SignInLinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

/** Opens Google to sign in, and shows that something is happening until the page changes. */
export function GoogleSignInLink({ children, ...style }: SignInLinkProps) {
  const { opening, handleClick } = useGoogleSignIn();

  return (
    <ButtonLink href={GOOGLE_SIGN_IN_URL} aria-busy={opening} onClick={handleClick} {...style}>
      {opening ? (
        <>
          <Spinner />
          Opening Google
        </>
      ) : (
        children
      )}
    </ButtonLink>
  );
}
