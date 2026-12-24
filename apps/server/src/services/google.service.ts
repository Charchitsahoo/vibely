import { OAuth2Client, type OAuth2ClientOptions } from 'google-auth-library';
import { isSameSecret, sha256 } from '../utils/tokens.ts';
import { SignInError } from './sign-in-error.ts';

// Google normally answers within a second. A request without an answer is repeated twice.
const REQUEST_TIMEOUT_MS = 5_000;

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  picture: string;
}

/** Secrets that tie Google's response to the browser that started signing in. */
export interface SignInAttempt {
  state: string;
  nonce: string;
  codeVerifier: string;
}

export interface GoogleAuth {
  getAuthorizationUrl(attempt: SignInAttempt): string;
  /** Exchanges the one-time code for a verified profile. */
  getProfile(code: string, attempt: SignInAttempt): Promise<GoogleProfile>;
}

interface GoogleAuthOptions {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  /** Replaces Google's own addresses in tests. */
  endpoints?: OAuth2ClientOptions['endpoints'];
}

export function createGoogleAuth(options: GoogleAuthOptions): GoogleAuth {
  const { clientId, redirectUri } = options;
  const client = new OAuth2Client({
    ...options,
    transporterOptions: { timeout: REQUEST_TIMEOUT_MS },
  });

  return {
    getAuthorizationUrl({ state, nonce, codeVerifier }) {
      const url = new URL(client.endpoints.oauth2AuthBaseUrl);
      url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        nonce,
        code_challenge: sha256(codeVerifier).toString('base64url'),
        code_challenge_method: 'S256',
        // Lets people on shared devices choose which account to use.
        prompt: 'select_account',
      }).toString();
      return url.href;
    },

    async getProfile(code, { nonce, codeVerifier }) {
      // Only the ID token is used. Google's access token is discarded, never stored.
      const { tokens } = await client.getToken({ code, codeVerifier });
      if (!tokens.id_token) {
        throw new SignInError('failed', 'Google did not return an ID token');
      }

      // Checks the signature, issuer, audience and expiry time.
      const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId });
      const claims = ticket.getPayload();
      if (!claims?.nonce || !isSameSecret(claims.nonce, nonce)) {
        throw new SignInError('failed', 'The ID token belongs to a different sign-in attempt');
      }
      if (!claims.email || !claims.email_verified) {
        throw new SignInError('unverified', 'The Google email address is not verified');
      }

      return {
        googleId: claims.sub,
        email: claims.email.toLowerCase(),
        name: claims.name ?? '',
        picture: claims.picture?.startsWith('https://') ? claims.picture : '',
      };
    },
  };
}
