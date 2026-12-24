import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import { SignInError } from './services/sign-in-error.ts';
import { DatabaseUnavailableError } from './utils/http-error.ts';
import { APP_URL, maya, readBody, startTestApp } from './testing/test-app.ts';

let app: Awaited<ReturnType<typeof startTestApp>>;

beforeEach(async () => {
  app = await startTestApp();
  // Failed sign-ins are logged on purpose. Keep them out of the test report.
  mock.method(console, 'error', () => {});
});

afterEach(() => {
  app.close();
  mock.restoreAll();
});

function assertSignInProblem(response: Response, reason: string): void {
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), `${APP_URL}/sign-in?error=${reason}`);
}

describe('signing in', () => {
  test('starts at Google and keeps the attempt in a protected cookie', async () => {
    const response = await app.openBrowser().send('GET', '/api/auth/google');

    assert.equal(response.status, 302);
    assert.match(
      response.headers.get('location')!,
      /^https:\/\/google\.example\/auth\?state=.{43}$/,
    );
    const [cookie = ''] = response.headers.getSetCookie();
    assert.match(cookie, /^vibely_sign_in=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });

  test('creates an account on the first visit and opens the dashboard', async () => {
    const browser = app.openBrowser();
    const response = await browser.signIn();

    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), `${APP_URL}/dashboard`);
    assert.equal(app.users.size, 1);

    const session = response.headers.getSetCookie().find((c) => c.startsWith('vibely_session='))!;
    assert.match(session, /HttpOnly/);
    assert.match(session, /SameSite=Lax/);

    const me = await browser.send('GET', '/api/auth/me');
    assert.equal(me.status, 200);
    const { data } = await readBody(me);
    assert.equal(data?.user.email, maya.email);
    assert.equal(data?.user.displayName, 'Maya Rao');
    assert.match(String(data?.user.username), /^maya\d{4}$/);
  });

  test('keeps location private until someone changes it', async () => {
    const browser = app.openBrowser();
    await browser.signIn();

    const { data } = await readBody(await browser.send('GET', '/api/auth/me'));
    assert.equal(data?.user.locationSharing, false);
    assert.equal(data?.user.visibility, 'friends');
  });

  test('never sends the Google ID or internal fields to the browser', async () => {
    const browser = app.openBrowser();
    await browser.signIn();

    const { data } = await readBody(await browser.send('GET', '/api/auth/me'));
    assert.deepEqual(Object.keys(data!.user).sort(), [
      'avatar',
      'bio',
      'createdAt',
      'displayName',
      'email',
      'id',
      'locationSharing',
      'username',
      'visibility',
    ]);
  });

  test('tells the web app which account is signed in, and nothing else', async () => {
    const browser = app.openBrowser();
    const response = await browser.signIn();

    const readable = response.headers.getSetCookie().filter((c) => !c.includes('HttpOnly'));
    assert.equal(readable.length, 1);
    const [user] = app.users.values();
    assert.match(readable[0]!, new RegExp(`^vibely_signed_in=${user!.id};`));
  });

  test('stores only a hash of the session token', async () => {
    const browser = app.openBrowser();
    await browser.signIn();

    const token = browser.cookies.get('vibely_session')!;
    assert.equal(token.length, 43);
    assert.equal(app.sessions.size, 1);
    assert.ok(!JSON.stringify([...app.sessions.values()]).includes(token));
  });

  test('reuses the account of a returning visitor and replaces the old session', async () => {
    const browser = app.openBrowser();
    await browser.signIn();
    const oldToken = browser.cookies.get('vibely_session')!;
    await browser.signIn();

    assert.equal(app.users.size, 1);
    assert.equal(app.sessions.size, 1);
    assert.notEqual(browser.cookies.get('vibely_session'), oldToken);
  });

  test('explains a cancelled sign-in without contacting Google or creating an account', async () => {
    const browser = app.openBrowser();
    const callback = await browser.startSignIn({ error: 'access_denied' });

    assertSignInProblem(await browser.send('GET', callback), 'cancelled');
    assert.equal(app.script.calls, 0);
    assert.equal(app.users.size, 0);
  });

  test('rejects a response that belongs to another browser', async () => {
    const victim = app.openBrowser();
    await victim.startSignIn();
    const attackersCallback = await app.openBrowser().startSignIn();

    assertSignInProblem(await victim.send('GET', attackersCallback), 'expired');
    assertSignInProblem(await app.openBrowser().send('GET', attackersCallback), 'expired');
    assert.equal(app.script.calls, 0);
  });

  test('accepts each response from Google only once', async () => {
    const browser = app.openBrowser();
    const callback = await browser.startSignIn();

    const first = await browser.send('GET', callback);
    assert.equal(first.headers.get('location'), `${APP_URL}/dashboard`);
    assertSignInProblem(await browser.send('GET', callback), 'expired');
  });

  test('explains problems reported by Google', async () => {
    const browser = app.openBrowser();

    assertSignInProblem(await browser.signIn(new Error('invalid_grant')), 'failed');
    assertSignInProblem(await browser.signIn(new SignInError('unverified', 'test')), 'unverified');
    assert.equal(app.users.size, 0);
    assert.equal(browser.cookies.has('vibely_session'), false);
  });

  test('does not hand an account to another Google account with the same address', async () => {
    await app.openBrowser().signIn();
    const other = app.openBrowser();

    const response = await other.signIn({ ...maya, googleId: 'someone-else' });
    assertSignInProblem(response, 'email-in-use');
    assert.equal(app.users.size, 1);
    assert.equal(other.cookies.has('vibely_session'), false);
  });

  test('is unavailable while the database is offline', async () => {
    const browser = app.openBrowser();
    const callback = await browser.startSignIn();
    app.database.ready = false;

    assertSignInProblem(await browser.send('GET', '/api/auth/google'), 'unavailable');
    assertSignInProblem(await browser.send('GET', callback), 'unavailable');
    assert.equal((await browser.send('GET', '/api/auth/me')).status, 503);
  });

  test('explains a database that disappears halfway', async () => {
    const browser = app.openBrowser();
    await browser.signIn();
    app.userRepository.findByGoogleId = () => Promise.reject(new DatabaseUnavailableError());
    app.sessionRepository.findById = () => Promise.reject(new DatabaseUnavailableError());

    assertSignInProblem(await browser.signIn(), 'unavailable');
    const response = await browser.send('GET', '/api/auth/me');
    assert.equal(response.status, 503);
    assert.match((await readBody(response)).message!, /temporarily unavailable/);
    // The session may still be fine, so the browser has to keep its cookies.
    assert.ok(browser.cookies.has('vibely_session'));
  });

  test('is unavailable until Google sign-in is configured', async () => {
    const unconfigured = await startTestApp({ google: null });
    try {
      const response = await unconfigured.openBrowser().send('GET', '/api/auth/google');
      assertSignInProblem(response, 'unavailable');
    } finally {
      unconfigured.close();
    }
  });

  test('limits repeated attempts', async () => {
    const browser = app.openBrowser();
    const responses = await Promise.all(
      Array.from({ length: 61 }, () => browser.send('GET', '/api/auth/google')),
    );

    const blocked = responses.filter((r) => r.headers.get('location')?.includes('error='));
    assert.equal(blocked.length, 1);
    assertSignInProblem(blocked[0]!, 'too-many-attempts');
  });

  test('uses secure, host-bound cookies when the app is served over https', async () => {
    const secure = await startTestApp({ appUrl: 'https://vibely.example' });
    try {
      const browser = secure.openBrowser();
      const response = await browser.signIn();

      assert.equal(response.headers.get('location'), 'https://vibely.example/dashboard');
      const cookies = response.headers.getSetCookie().filter((cookie) => !/=;/.test(cookie));
      assert.equal(cookies.length, 2);
      for (const cookie of cookies) assert.match(cookie, /; Secure/);
      assert.ok(cookies.some((c) => /^__Host-vibely_session=.*Path=\/;.*HttpOnly/.test(c)));
      assert.ok(cookies.every((cookie) => !/Domain=/i.test(cookie)));
    } finally {
      secure.close();
    }
  });
});

describe('sessions', () => {
  test('are required for account information', async () => {
    const response = await app.openBrowser().send('GET', '/api/auth/me');

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { status: 'error', message: 'Sign in to continue' });
  });

  test('cannot be guessed, and invalid ones are cleared', async () => {
    const browser = app.openBrowser();
    browser.cookies.set('vibely_session', 'made-up-token');
    browser.cookies.set('vibely_signed_in', '1');

    assert.equal((await browser.send('GET', '/api/auth/me')).status, 401);
    assert.equal(browser.cookies.size, 0);
  });

  test('stop working after 30 days', async () => {
    const browser = app.openBrowser();
    await browser.signIn();
    const day = 24 * 60 * 60 * 1000;
    const now = Date.now();

    mock.method(Date, 'now', () => now + 29 * day);
    assert.equal((await browser.send('GET', '/api/auth/me')).status, 200);
    mock.method(Date, 'now', () => now + 31 * day);
    assert.equal((await browser.send('GET', '/api/auth/me')).status, 401);
  });

  test('end on the server when signing out, not only in the browser', async () => {
    const browser = app.openBrowser();
    await browser.signIn();
    const stolen = browser.cookies.get('vibely_session')!;

    const response = await browser.send('POST', '/api/auth/logout');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok', message: 'Signed out' });
    assert.equal(browser.cookies.size, 0);
    assert.equal(app.sessions.size, 0);

    browser.cookies.set('vibely_session', stolen);
    assert.equal((await browser.send('GET', '/api/auth/me')).status, 401);
  });

  test('cannot be ended by another website', async () => {
    const browser = app.openBrowser();
    await browser.signIn();

    for (const origin of ['https://evil.example', 'null', null]) {
      const response = await browser.send('POST', '/api/auth/logout', { origin });
      assert.equal(response.status, 403);
    }
    assert.equal((await browser.send('GET', '/api/auth/me')).status, 200);
  });
});

describe('PATCH /api/users/profile', () => {
  async function update(body: unknown, origin?: string) {
    const browser = app.openBrowser();
    await browser.signIn();
    return browser.send('PATCH', '/api/users/profile', { body, ...(origin && { origin }) });
  }

  test('saves changes and returns the updated account', async () => {
    const browser = app.openBrowser();
    await browser.signIn();
    const response = await browser.send('PATCH', '/api/users/profile', {
      body: {
        username: ' Maya_Maps ',
        displayName: '  Maya   R. ',
        bio: 'Dumplings\nfirst.',
        locationSharing: true,
        visibility: 'hidden',
      },
    });

    assert.equal(response.status, 200);
    const { data } = await readBody(await browser.send('GET', '/api/auth/me'));
    assert.equal(data?.user.username, 'maya_maps');
    assert.equal(data?.user.displayName, 'Maya R.');
    assert.equal(data?.user.bio, 'Dumplings first.');
    assert.equal(data?.user.locationSharing, true);
    assert.equal(data?.user.visibility, 'hidden');
  });

  test('refuses to change the Google ID, email or any unknown field', async () => {
    const response = await update({ googleId: 'x', email: 'new@example.com', status: 'online' });

    assert.equal(response.status, 400);
    assert.deepEqual((await readBody(response)).errors, {
      googleId: 'This field cannot be changed',
      email: 'This field cannot be changed',
      status: 'This field cannot be changed',
    });
    const [user] = app.users.values();
    assert.equal(user?.googleId, maya.googleId);
    assert.equal(user?.email, maya.email);
  });

  test('explains invalid values field by field', async () => {
    const response = await update({
      username: '1',
      displayName: '   ',
      bio: 'x'.repeat(161),
      locationSharing: 'yes',
      visibility: 'everyone',
    });

    assert.equal(response.status, 400);
    assert.deepEqual((await readBody(response)).errors, {
      username: 'Use 3 to 20 letters, numbers or underscores, starting with a letter',
      displayName: 'Enter a display name',
      bio: 'The bio can have up to 160 characters',
      locationSharing: 'Choose on or off',
      visibility: 'Choose who can see your location',
    });
  });

  test('rejects reserved and invisible names, query operators and other bodies', async () => {
    const invisible = { displayName: '\u200B' };
    const bodies = [{ username: 'admin' }, { username: { $ne: null } }, invisible, ['bio'], null];
    for (const body of bodies) {
      assert.equal((await update(body)).status, 400, JSON.stringify(body));
    }
  });

  test('reports a username that is already taken', async () => {
    const maya = app.openBrowser();
    await maya.signIn();
    await maya.send('PATCH', '/api/users/profile', { body: { username: 'nightowl' } });

    const leo = app.openBrowser();
    await leo.signIn({
      googleId: 'google-leo',
      email: 'leo@example.com',
      name: 'Leo',
      picture: '',
    });
    const response = await leo.send('PATCH', '/api/users/profile', {
      body: { username: 'NightOwl' },
    });

    assert.equal(response.status, 409);
    assert.match((await readBody(response)).errors!.username!, /taken/);
  });

  test('requires a session and the right origin', async () => {
    const body = { bio: 'changed' };
    const anonymous = await app.openBrowser().send('PATCH', '/api/users/profile', { body });

    assert.equal(anonymous.status, 401);
    assert.equal((await update(body, 'https://evil.example')).status, 403);
    assert.equal([...app.users.values()][0]?.bio, '');
  });
});
