import { Link } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { buttonStyles } from '../ui/button-styles';
import { Icon } from '../ui/Icon';
import { GoogleSignInLink, type SignInLinkProps } from './GoogleSignInLink';

interface StartLinkProps extends Omit<SignInLinkProps, 'children'> {
  /** Adds an arrow that moves on hover. */
  arrow?: boolean;
}

/** The main call to action: Google for visitors, the dashboard for people signed in. */
export function StartLink({ arrow = false, ...style }: StartLinkProps) {
  const { status } = useAuth().session;
  const icon = arrow && (
    <Icon
      name="arrow-right"
      className="size-5 transition-transform duration-300 ease-soft group-hover/button:translate-x-1"
    />
  );

  if (status === 'signed-in') {
    return (
      <Link to="/dashboard" className={buttonStyles(style.variant, style.size, style.className)}>
        Open dashboard
        {icon}
      </Link>
    );
  }
  return (
    <GoogleSignInLink {...style}>
      Get Started
      {icon}
    </GoogleSignInLink>
  );
}
