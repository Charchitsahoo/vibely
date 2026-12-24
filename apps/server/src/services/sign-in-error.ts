/** Reasons the sign-in page can explain. They appear in its address as ?error=... */
export type SignInFailure =
  | 'cancelled'
  | 'expired'
  | 'failed'
  | 'unverified'
  | 'email-in-use'
  | 'unavailable'
  | 'too-many-attempts';

export class SignInError extends Error {
  readonly reason: SignInFailure;

  constructor(reason: SignInFailure, message: string) {
    super(message);
    this.name = 'SignInError';
    this.reason = reason;
  }
}
