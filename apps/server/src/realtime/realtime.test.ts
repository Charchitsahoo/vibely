import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import type { GoogleProfile } from '../services/google.service.ts';
import { getDistanceKm } from '../testing/distance.ts';
import { maya, startTestApp } from '../testing/test-app.ts';
import { type ConnectOptions, getRefusal, openSocket, sleep } from '../testing/test-socket.ts';
import type { Visibility } from '../types/user.ts';

type App = Awaited<ReturnType<typeof startTestApp>>;
type Browser = ReturnType<App['openBrowser']>;
type Connection = ReturnType<typeof openSocket>;

const leo: GoogleProfile = {
  googleId: 'google-leo',
  email: 'leo@example.com',
  name: 'Leo Park',
  picture: 'https://images.example/leo.png',
};
const lisbon = { latitude: 38.7223, longitude: -9.1393 };
const porto = { latitude: 41.1579, longitude: -8.6291 };

const GRACE_MS = 120;
/** Long enough for a message to arrive if one was sent, without the grace period. */
const QUIET_MS = 60;

let app: App;
let connections: Connection[];

beforeEach(async () => {
  app = await startTestApp({}, { graceMs: GRACE_MS, minUpdateIntervalMs: 0, expiryCheckMs: 20 });
  connections = [];
});

afterEach(async () => {
  for (const connection of connections) connection.close();
  await app.close();
});

async function signIn(profile: GoogleProfile, visibility: Visibility = 'public') {
  const browser = app.openBrowser();
  await browser.signIn(profile);
  await setSharing(browser, { visibility });
  return browser;
}

async function setSharing(browser: Browser, body: object) {
  const response = await browser.send('PATCH', '/api/users/location-sharing', { body });
  assert.equal(response.status, 200);
}

async function connect(browser: Browser, options: ConnectOptions = {}): Promise<Connection> {
  const connection = openSocket(app.baseUrl, { cookies: browser.cookies, ...options });
  connections.push(connection);
  assert.equal((await connection.next('connection:status')).status, 'ready');
  return connection;
}

const getUser = (profile: GoogleProfile) =>
  [...app.users.values()].find((user) => user.googleId === profile.googleId)!;
const personOf = (message: Record<string, unknown>) =>
  message.person as { id: string; location: (typeof lisbon & { live: boolean }) | null };

/** Maya watches while Leo is connected. */
async function startPair(leosVisibility: Visibility = 'public') {
  const mayasBrowser = await signIn(maya);
  const leosBrowser = await signIn(leo, leosVisibility);
  const viewer = await connect(mayasBrowser);
  await viewer.next('presence:update');
  const mover = await connect(leosBrowser);
  if (leosVisibility === 'public') await viewer.next('presence:online');
  else await sleep(QUIET_MS);
  return { mayasBrowser, leosBrowser, viewer, mover, leoId: getUser(leo).id };
}

describe('connecting', () => {
  test('works with the session cookie, over either transport', async () => {
    const browser = await signIn(maya);
    for (const transport of ['websocket', 'polling'] as const) {
      const { messages } = await connect(browser, { transport });
      await sleep(10);
      assert.ok(messages.some(({ event }) => event === 'presence:update'));
    }
  });

  test('is refused without a valid session', async () => {
    assert.equal(await getRefusal(app.baseUrl), 'unauthorized');
    const cookies = new Map([['vibely_session', 'made-up']]);
    assert.equal(await getRefusal(app.baseUrl, { cookies }), 'unauthorized');
  });

  test('is refused after the session has expired', async () => {
    const { cookies } = await signIn(maya);
    for (const session of app.sessions.values()) session.expiresAt = new Date(Date.now() - 1);
    assert.equal(await getRefusal(app.baseUrl, { cookies }), 'unauthorized');
  });

  test('is refused for other websites, although the cookie is valid', async () => {
    const { cookies } = await signIn(maya);
    const origin = 'https://evil.example';
    for (const transport of ['websocket', 'polling'] as const) {
      assert.equal(await getRefusal(app.baseUrl, { cookies, origin, transport }), 'blocked');
    }
  });

  test('is refused while the database is offline', async () => {
    const { cookies } = await signIn(maya);
    app.database.ready = false;
    assert.equal(await getRefusal(app.baseUrl, { cookies }), 'unavailable');
  });

  test('ignores an account ID sent by the client', async () => {
    await signIn(leo);
    const browser = await signIn(maya);
    const { id } = getUser(leo);
    const mover = await connect(browser, { auth: { userId: id, id } });
    await setSharing(browser, { enabled: true });
    assert.equal((await mover.send('location:update', { ...lisbon, id })).ok, false);
    assert.equal((await mover.send('location:update', lisbon)).ok, true);
    assert.ok(getUser(maya).location);
    assert.equal(getUser(leo).location, null);
  });

  test('ends as soon as the session does', async () => {
    const browser = await signIn(maya);
    const other = await signIn(maya);
    const first = await connect(browser);
    const second = await connect(browser);
    const elsewhere = await connect(other);

    await browser.send('POST', '/api/auth/logout');
    for (const { next } of [first, second]) {
      assert.equal((await next('connection:status')).status, 'session-ended');
    }
    await sleep(QUIET_MS);
    assert.equal(first.socket.connected, false);
    assert.equal(elsewhere.socket.connected, true);

    // Connections notice an expired session without sending anything.
    elsewhere.socket.io.reconnection(false);
    for (const socket of app.realtimeSockets()) socket.data.expiresAt = Date.now() - 1;
    assert.equal((await elsewhere.next('connection:status')).status, 'session-ended');
  });

  test('is limited to a sensible number of connections per person', async () => {
    const browser = await signIn(maya);
    await Promise.all(Array.from({ length: 20 }, () => connect(browser)));
    assert.equal(await getRefusal(app.baseUrl, { cookies: browser.cookies }), 'too-many');
  });

  test('comes back by itself after a lost connection', async () => {
    const { viewer, mover } = await startPair();
    mover.socket.io.engine.close();
    assert.equal((await mover.next('connection:status')).status, 'ready');
    await sleep(GRACE_MS + QUIET_MS);
    assert.ok(!viewer.getEvents().includes('presence:offline'));
  });
});

describe('presence', () => {
  test('tells others when someone comes and goes, without private details', async () => {
    const viewer = await connect(await signIn(maya));
    assert.deepEqual((await viewer.next('presence:update')).people, []);

    const mover = await connect(await signIn(leo));
    const { person } = await viewer.next('presence:online');
    const { id, username, displayName, avatar } = getUser(leo);
    assert.deepEqual(person, { id, username, displayName, avatar, location: null });

    // The newcomer sees who was there before, but not themselves.
    const { people } = await mover.next('presence:update');
    assert.deepEqual(
      people?.map((other) => other.id),
      [getUser(maya).id],
    );

    mover.close();
    assert.equal((await viewer.next('presence:offline')).id, id);
  });

  test('lasts until the last tab or device is gone', async () => {
    const { leosBrowser, viewer, mover } = await startPair();
    const secondTab = await connect(leosBrowser);
    const otherDevice = await connect(await signIn(leo));

    mover.close();
    secondTab.close();
    await sleep(GRACE_MS + QUIET_MS);
    assert.deepEqual(viewer.getEvents(), []);

    otherDevice.close();
    await viewer.next('presence:offline');
  });

  test('survives a quick reload, but not signing out', async () => {
    const { leosBrowser, viewer, mover } = await startPair();
    mover.close();
    await connect(leosBrowser);
    await sleep(GRACE_MS + QUIET_MS);
    assert.deepEqual(viewer.getEvents(), []);

    await leosBrowser.send('POST', '/api/auth/logout');
    await sleep(QUIET_MS);
    assert.deepEqual(viewer.getEvents(), ['presence:offline']);
  });

  for (const visibility of ['friends', 'hidden'] as const) {
    test(`is never revealed for "${visibility}"`, async () => {
      const { mayasBrowser, leosBrowser, viewer, mover } = await startPair(visibility);
      await setSharing(leosBrowser, { enabled: true });
      assert.equal((await mover.send('location:update', lisbon)).ok, true);
      const lateViewer = await connect(mayasBrowser);
      assert.deepEqual((await lateViewer.next('presence:update')).people, []);

      await setSharing(leosBrowser, { enabled: false });
      mover.close();
      await sleep(GRACE_MS + QUIET_MS);
      assert.deepEqual(viewer.getEvents(), []);
    });
  }

  test('ends at once when signing out right after a reload', async () => {
    const { leosBrowser, viewer, mover } = await startPair();
    mover.close();
    await sleep(10);
    await leosBrowser.send('POST', '/api/auth/logout');
    await sleep(QUIET_MS);
    assert.ok(viewer.messages.some(({ event }) => event === 'presence:offline'));
  });

  test('follows a change of the audience at once', async () => {
    const { leosBrowser, viewer, mover, leoId } = await startPair();
    await setSharing(leosBrowser, { enabled: true });
    await mover.send('location:update', lisbon);
    await viewer.next('location:changed');

    for (const visibility of ['hidden', 'friends'] as const) {
      await setSharing(leosBrowser, { visibility });
      assert.equal((await viewer.next('presence:offline')).id, leoId);
      assert.equal((await viewer.next('location:removed')).id, leoId);
      assert.equal((await mover.next('visibility:changed')).visibility, visibility);
      await mover.send('location:update', visibility === 'hidden' ? porto : lisbon);
      await sleep(QUIET_MS);
      assert.deepEqual(viewer.getEvents(), []);

      await setSharing(leosBrowser, { visibility: 'public' });
      await viewer.next('presence:online');
      assert.ok(personOf(await viewer.next('location:changed')).location?.live);
      await mover.next('visibility:changed');
    }
  });
});

describe('live location', () => {
  test('reaches others as an approximate spot, never as the exact position', async () => {
    const { leosBrowser, viewer, mover, leoId } = await startPair();
    await setSharing(leosBrowser, { enabled: true });

    for (const position of [lisbon, porto]) {
      const reply = await mover.send('location:update', position);
      assert.ok(reply.ok);
      const { id, location } = personOf(await viewer.next('location:changed'));
      assert.equal(id, leoId);
      assert.equal(location?.live, true);
      const distance = getDistanceKm(position, location!);
      assert.ok(distance > 0.01 && distance <= 2, `${distance} km away`);
      assert.deepEqual(
        [reply.location.latitude, reply.location.longitude],
        [location!.latitude, location!.longitude],
      );
    }
    assert.equal(viewer.getEvents().length, 0);
  });

  test('is only saved and sent when the spot really changes', async () => {
    const { leosBrowser, viewer, mover } = await startPair();
    await setSharing(leosBrowser, { enabled: true });
    let saves = 0;
    const { saveLocation } = app.userRepository;
    app.userRepository.saveLocation = (...args) => {
      saves += 1;
      return saveLocation(...args);
    };

    for (let step = 0; step < 5; step += 1) {
      const position = { ...lisbon, latitude: lisbon.latitude + step * 1e-5 };
      assert.equal((await mover.send('location:update', position)).ok, true);
    }
    await sleep(QUIET_MS);
    assert.equal(saves, 1);
    assert.deepEqual(viewer.getEvents(), ['location:changed']);
  });

  test('is refused while sharing is off', async () => {
    const { viewer, mover } = await startPair();
    const reply = await mover.send('location:update', lisbon);
    assert.deepEqual(reply, { ok: false, reason: 'sharing-off' });
    await sleep(QUIET_MS);
    assert.deepEqual(viewer.getEvents(), []);
    assert.equal(getUser(leo).location, null);
  });

  test('refuses anything that is not a position', async () => {
    const { leosBrowser, viewer, mover } = await startPair();
    await setSharing(leosBrowser, { enabled: true });
    const inputs = [
      undefined,
      null,
      'here',
      [38, -9],
      {},
      { latitude: 91, longitude: 0 },
      { latitude: 0, longitude: 181 },
      { latitude: '38', longitude: -9 },
      { latitude: Number.NaN, longitude: 0 },
      { ...lisbon, userId: getUser(maya).id },
    ];
    for (const input of inputs) {
      const reply = await mover.send('location:update', input);
      assert.deepEqual(reply, { ok: false, reason: 'invalid' }, JSON.stringify(input));
    }
    // Leaving out the callback must not crash the server.
    mover.socket.emit('location:update', lisbon);
    await viewer.next('location:changed');
  });

  test('cannot be used to send events to others', async () => {
    const { viewer, mover, leoId } = await startPair();
    mover.socket.emit('location:changed', { person: { id: leoId } });
    mover.socket.emit('presence:offline', { id: getUser(maya).id });
    await sleep(QUIET_MS);
    assert.deepEqual(viewer.getEvents(), []);
  });

  test('ends on every device when sharing is turned off', async () => {
    const { leosBrowser, viewer, mover, leoId } = await startPair();
    const otherTab = await connect(leosBrowser);
    await setSharing(leosBrowser, { enabled: true });
    await mover.send('location:update', lisbon);
    await viewer.next('location:changed');

    await leosBrowser.send('DELETE', '/api/users/location');
    assert.equal((await viewer.next('location:removed')).id, leoId);
    await otherTab.next('location:disabled');
    await mover.next('location:disabled');

    const late = await mover.send('location:update', porto);
    assert.deepEqual(late, { ok: false, reason: 'sharing-off' });
    await sleep(QUIET_MS);
    assert.deepEqual(viewer.getEvents(), []);
  });

  test('stops being called live when the device pauses or leaves', async () => {
    const { leosBrowser, viewer, mover } = await startPair();
    await connect(leosBrowser);
    await setSharing(leosBrowser, { enabled: true });
    const readLive = async () => personOf(await viewer.next('location:changed')).location?.live;

    await mover.send('location:update', lisbon);
    assert.equal(await readLive(), true);
    mover.socket.emit('location:pause');
    assert.equal(await readLive(), false);
    await mover.send('location:update', lisbon);
    assert.equal(await readLive(), true);
    // Another tab keeps the person online, but it does not follow their position.
    mover.close();
    assert.equal(await readLive(), false);
    assert.deepEqual(viewer.getEvents(), []);
  });

  test('is announced for changes through the REST API as well', async () => {
    const { leosBrowser, viewer } = await startPair();
    await setSharing(leosBrowser, { enabled: true });
    await leosBrowser.send('PUT', '/api/users/location', { body: lisbon });
    assert.equal(personOf(await viewer.next('location:changed')).location?.live, false);
  });
});

test('updates of one person are slowed down across all their devices', async () => {
  const slow = await startTestApp({}, { minUpdateIntervalMs: 300 });
  try {
    const browser = slow.openBrowser();
    await browser.signIn(maya);
    const body = { enabled: true };
    await browser.send('PATCH', '/api/users/location-sharing', { body });
    const devices = [0, 1].map(() => openSocket(slow.baseUrl, { cookies: browser.cookies }));
    await Promise.all(devices.map(({ next }) => next('connection:status')));

    assert.equal((await devices[0]!.send('location:update', lisbon)).ok, true);
    const reply = await devices[1]!.send('location:update', porto);
    assert.ok(!reply.ok && reply.reason === 'too-soon');
    assert.ok(reply.retryAfterMs! > 0 && reply.retryAfterMs! <= 300);
    await sleep(reply.retryAfterMs! + 5);
    assert.equal((await devices[1]!.send('location:update', porto)).ok, true);
    for (const { close } of devices) close();
  } finally {
    await slow.close();
  }
});

test('a server that shuts down says so', async () => {
  const connection = await connect(await signIn(maya));
  await app.close();
  assert.equal((await connection.next('connection:status')).status, 'restarting');
});
