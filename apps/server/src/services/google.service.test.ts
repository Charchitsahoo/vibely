import assert from 'node:assert/strict';
import { createHash, createSign, generateKeyPairSync } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import { createGoogleAuth, type GoogleAuth } from './google.service.ts';

const attempt = { state: 'state-value', nonce: 'nonce-value', codeVerifier: 'verifier-value' };
const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const otherKeys = generateKeyPairSync('rsa', { modulusLength: 2048 });

const now = () => Math.floor(Date.now() / 1000);
const validClaims = () => ({
  iss: 'https://accounts.google.com',
  aud: 'client-id',
  sub: '1234567890',
  email: 'Maya@Example.com',
  email_verified: true,
  name: 'Maya Rao',
  picture: 'https://images.example/maya.png',
  nonce: attempt.nonce,
  iat: now(),
  exp: now() + 3600,
});

function signToken(claims: object, key = keys.privateKey): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const content = `${encode({ alg: 'RS256', kid: 'test-key', typ: 'JWT' })}.${encode(claims)}`;
  return `${content}.${createSign('RSA-SHA256').update(content).sign(key, 'base64url')}`;
}

// Stands in for Google: issues the token below and publishes the matching public key.
let issuer: Server;
let google: GoogleAuth;
let idToken: string | undefined;
let tokenRequest: URLSearchParams;

before(async () => {
  issuer = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url === '/token') {
        tokenRequest = new URLSearchParams(body);
        res.end(JSON.stringify({ access_token: 'unused', id_token: idToken, expires_in: 3599 }));
      } else {
        const publicKey = keys.publicKey.export({ type: 'spki', format: 'pem' });
        res.end(JSON.stringify({ 'test-key': publicKey }));
      }
    });
  });
  await new Promise<void>((resolve) => issuer.listen(0, resolve));
  const origin = `http://localhost:${(issuer.address() as AddressInfo).port}`;

  google = createGoogleAuth({
    clientId: 'client-id',
    clientSecret: 'client-secret',
    redirectUri: 'http://localhost:5173/api/auth/google/callback',
    endpoints: {
      oauth2TokenUrl: `${origin}/token`,
      oauth2FederatedSignonPemCertsUrl: `${origin}/certs`,
    },
  });
});

after(() => issuer.close());

beforeEach(() => {
  idToken = signToken(validClaims());
});

test('the authorization URL asks for basic profile access and protects the attempt', () => {
  const url = new URL(google.getAuthorizationUrl(attempt));

  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    client_id: 'client-id',
    redirect_uri: 'http://localhost:5173/api/auth/google/callback',
    response_type: 'code',
    scope: 'openid email profile',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash('sha256').update(attempt.codeVerifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  assert.ok(!url.href.includes('client-secret'));
});

test('a valid response becomes a profile', async () => {
  assert.deepEqual(await google.getProfile('one-time-code', attempt), {
    googleId: '1234567890',
    email: 'maya@example.com',
    name: 'Maya Rao',
    picture: 'https://images.example/maya.png',
  });
  assert.equal(tokenRequest.get('code'), 'one-time-code');
  assert.equal(tokenRequest.get('code_verifier'), attempt.codeVerifier);
  assert.equal(tokenRequest.get('client_secret'), 'client-secret');
});

test('missing optional details get safe values', async () => {
  idToken = signToken({ ...validClaims(), name: undefined, picture: 'javascript:alert(1)' });

  const profile = await google.getProfile('code', attempt);
  assert.equal(profile.name, '');
  assert.equal(profile.picture, '');
});

const rejected: Array<[string, RegExp, () => string | undefined]> = [
  ['signed with another key', /signature/, () => signToken(validClaims(), otherKeys.privateKey)],
  [
    'issued for another app',
    /audience/,
    () => signToken({ ...validClaims(), aud: 'other-client' }),
  ],
  [
    'from another issuer',
    /issuer/,
    () => signToken({ ...validClaims(), iss: 'https://evil.example' }),
  ],
  [
    'that has expired',
    /too late/,
    () => signToken({ ...validClaims(), iat: now() - 9000, exp: now() - 5000 }),
  ],
  [
    'from another sign-in attempt',
    /different sign-in attempt/,
    () => signToken({ ...validClaims(), nonce: 'other' }),
  ],
  [
    'without a nonce',
    /different sign-in attempt/,
    () => signToken({ ...validClaims(), nonce: undefined }),
  ],
  [
    'without a verified email address',
    /not verified/,
    () => signToken({ ...validClaims(), email_verified: false }),
  ],
  ['that is missing', /did not return an ID token/, () => undefined],
];

for (const [description, message, createIdToken] of rejected) {
  test(`rejects an ID token ${description}`, async () => {
    idToken = createIdToken();
    await assert.rejects(google.getProfile('code', attempt), { message });
  });
}
