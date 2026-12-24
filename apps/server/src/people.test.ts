import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import type { GoogleProfile } from './services/google.service.ts';
import { getDistanceKm } from './testing/distance.ts';
import { APP_URL, maya, readBody, startTestApp } from './testing/test-app.ts';
import type { Visibility } from './types/user.ts';

type Browser = ReturnType<Awaited<ReturnType<typeof startTestApp>>['openBrowser']>;

const leo: GoogleProfile = {
  googleId: 'google-leo',
  email: 'leo@example.com',
  name: 'Leo Park',
  picture: 'https://images.example/leo.png',
};
const lisbon = { latitude: 38.7223, longitude: -9.1393 };

let app: Awaited<ReturnType<typeof startTestApp>>;

beforeEach(async () => {
  app = await startTestApp();
});

afterEach(() => {
  app.close();
  mock.restoreAll();
});

async function signIn(profile: GoogleProfile = maya): Promise<Browser> {
  const browser = app.openBrowser();
  await browser.signIn(profile);
  return browser;
}

function getUser(profile: GoogleProfile = maya) {
  return [...app.users.values()].find((user) => user.googleId === profile.googleId)!;
}

/** Signs in and appears on the map, the way the web app does it. */
async function share(
  profile: GoogleProfile,
  visibility: Visibility = 'public',
  position = lisbon,
): Promise<Browser> {
  const browser = await signIn(profile);
  const settings = { enabled: true, visibility };
  await browser.send('PATCH', '/api/users/location-sharing', { body: settings });
  assert.equal((await browser.send('PUT', '/api/users/location', { body: position })).status, 200);
  return browser;
}

async function getData(browser: Browser, path: string) {
  const response = await browser.send('GET', `/api/users${path}`);
  assert.equal(response.status, 200, path);
  return (await readBody(response)).data!;
}

describe('sharing a location', () => {
  test('is refused until sharing is turned on', async () => {
    const browser = await signIn();
    const response = await browser.send('PUT', '/api/users/location', { body: lisbon });

    assert.equal(response.status, 409);
    assert.equal(getUser().location, null);
  });

  test('keeps an approximate spot and never the exact position', async () => {
    const browser = await share(maya);

    const { location } = getUser();
    const distance = getDistanceKm(lisbon, location!);
    assert.ok(distance > 0.05 && distance <= 2, `${distance} km away`);
    assert.ok(!JSON.stringify([...app.users.values()]).includes(String(lisbon.latitude)));

    const { data } = await readBody(await browser.send('GET', '/api/auth/me'));
    assert.equal(data?.user.locationSharing, true);
    assert.equal(data?.user.visibility, 'public');
    assert.deepEqual(data?.user.location, {
      ...location,
      updatedAt: location!.updatedAt.toISOString(),
    });
  });

  test('ends and erases the spot, with either request', async () => {
    const browser = await share(maya);
    const turnedOff = await browser.send('PATCH', '/api/users/location-sharing', {
      body: { enabled: false },
    });
    assert.equal(turnedOff.status, 200);
    assert.equal(getUser().location, null);
    assert.equal(getUser().visibility, 'public', 'the audience is kept for next time');

    await share(maya);
    assert.notEqual(getUser().location, null);
    const removed = await browser.send('DELETE', '/api/users/location');
    assert.equal(removed.status, 200);
    assert.equal((await readBody(removed)).data?.user.locationSharing, false);
    assert.equal(getUser().location, null);

    const late = await browser.send('PUT', '/api/users/location', { body: lisbon });
    assert.equal(late.status, 409, 'an update that arrives late is refused');
  });

  test('refuses positions that do not exist', async () => {
    const browser = await share(maya);
    const before = getUser().location;
    const bodies = [
      { latitude: 90.1, longitude: 0 },
      { latitude: 0, longitude: -180.5 },
      { latitude: '38.7', longitude: -9.1 },
      { latitude: 38.7 },
      { latitude: null, longitude: null },
      { latitude: { $gt: 0 }, longitude: 0 },
      { ...lisbon, accuracy: 5 },
      [38.7, -9.1],
      {},
    ];
    for (const body of bodies) {
      const response = await browser.send('PUT', '/api/users/location', { body });
      assert.equal(response.status, 400, JSON.stringify(body));
    }
    assert.deepEqual(getUser().location, before);
  });

  test('refuses unknown settings', async () => {
    const browser = await signIn();
    const response = await browser.send('PATCH', '/api/users/location-sharing', {
      body: { enabled: 'yes', visibility: 'everyone', location: lisbon },
    });

    assert.equal(response.status, 400);
    assert.deepEqual((await readBody(response)).errors, {
      enabled: 'Choose on or off',
      visibility: 'Choose who can see you',
      location: 'This field cannot be changed',
    });
    // There is one way to change these settings, so nothing can skip erasing the spot.
    const profile = await browser.send('PATCH', '/api/users/profile', {
      body: { locationSharing: true },
    });
    assert.equal(profile.status, 400);
  });

  test('is limited to ten updates a minute for each person', async () => {
    const browser = await share(maya);
    for (let update = 2; update <= 10; update += 1) {
      const response = await browser.send('PUT', '/api/users/location', { body: lisbon });
      assert.equal(response.status, 200);
    }
    const response = await browser.send('PUT', '/api/users/location', { body: lisbon });
    assert.equal(response.status, 429);
    assert.match((await readBody(response)).message!, /wait a minute/);

    await share(leo);
    assert.equal((await browser.send('DELETE', '/api/users/location')).status, 200);
  });
});

describe('finding people', () => {
  test('shows public details and an approximate spot, but nothing private', async () => {
    await share(maya);
    const viewer = await signIn(leo);
    const { id, username, location } = getUser();
    const { latitude, longitude } = location!;
    const summary = {
      id,
      username,
      displayName: 'Maya Rao',
      avatar: maya.picture,
      location: { latitude, longitude, updatedDaysAgo: 0 },
    };

    assert.deepEqual(await getData(viewer, '/map'), { people: [summary], hasMore: false });
    assert.deepEqual(await getData(viewer, '/search?q=may'), { people: [summary], hasMore: false });
    assert.deepEqual(await getData(viewer, '/suggestions'), { people: [summary] });
    assert.deepEqual(await getData(viewer, `/${id}`), {
      user: { id, username, displayName: 'Maya Rao', avatar: maya.picture, bio: '', onMap: true },
    });
  });

  for (const visibility of ['friends', 'hidden'] as const) {
    test(`never shows someone whose audience is "${visibility}"`, async () => {
      await share(maya, visibility);
      const viewer = await share(leo);

      assert.deepEqual((await getData(viewer, '/map')).people, []);
      assert.deepEqual((await getData(viewer, '/search?q=maya')).people, []);
      assert.deepEqual((await getData(viewer, '/suggestions')).people, []);

      const hidden = await viewer.send('GET', `/api/users/${getUser().id}`);
      const unknown = await viewer.send('GET', '/api/users/0123456789abcdef01234567');
      const invalid = await viewer.send('GET', '/api/users/nobody');
      assert.deepEqual([hidden.status, unknown.status, invalid.status], [404, 404, 404]);
      assert.deepEqual(await readBody(hidden), await readBody(unknown), 'answers look the same');
    });
  }

  test('forgets people as soon as they hide or stop sharing', async () => {
    const owner = await share(maya);
    const viewer = await signIn(leo);
    assert.equal((await getData(viewer, '/map')).people?.length, 1);

    await owner.send('DELETE', '/api/users/location');
    assert.deepEqual((await getData(viewer, '/map')).people, []);
    const [found] = (await getData(viewer, '/search?q=maya')).people!;
    assert.equal(found?.location, null);
    assert.equal((await getData(viewer, `/${getUser().id}`)).user.onMap, false);

    await owner.send('PATCH', '/api/users/location-sharing', { body: { visibility: 'hidden' } });
    assert.deepEqual((await getData(viewer, '/search?q=maya')).people, []);
  });

  test('leaves the viewer out of every list', async () => {
    const browser = await share(maya);

    assert.deepEqual((await getData(browser, '/map')).people, []);
    assert.deepEqual((await getData(browser, '/search?q=maya')).people, []);
    assert.deepEqual((await getData(browser, '/suggestions')).people, []);
  });

  test('can be limited to an area and to recent updates', async () => {
    await share(maya);
    const viewer = await signIn(leo);
    const count = async (query: string) => (await getData(viewer, `/map?${query}`)).people?.length;

    assert.equal(await count('latitude=38.7&longitude=-9.1&radius=20'), 1);
    assert.equal(await count('latitude=52.5&longitude=13.4&radius=500'), 0);
    assert.equal(await count('updatedWithin=1'), 1);

    app.users.set(getUser().id, {
      ...getUser(),
      location: { ...getUser().location!, updatedAt: new Date(Date.now() - 3 * 86_400_000) },
    });
    assert.equal(await count('updatedWithin=1'), 0);
    assert.equal(await count('updatedWithin=7'), 1);
    const [person] = (await getData(viewer, '/map')).people!;
    assert.equal((person?.location as { updatedDaysAgo: number }).updatedDaysAgo, 3);
  });

  test('refuses queries that make no sense', async () => {
    const browser = await signIn();
    const queries = [
      '/map?latitude=38.7',
      '/map?latitude=38.7&longitude=-9.1',
      '/map?latitude=91&longitude=0&radius=5',
      '/map?latitude=&longitude=&radius=',
      '/map?latitude=38.7&longitude=-9.1&radius=0',
      '/map?latitude=38.7&longitude=-9.1&radius=50000',
      '/map?updatedWithin=1.5',
      '/map?updatedWithin[$gt]=1',
      '/map?limit=100000',
      '/search',
      '/search?q=',
      '/search?q=%20@%20',
      '/search?q=a&q=b',
      `/search?q=${'x'.repeat(41)}`,
    ];
    for (const query of queries) {
      const response = await browser.send('GET', `/api/users${query}`);
      assert.equal(response.status, 400, query);
    }
  });

  test('never returns more than the limit, and says when there is more', async () => {
    const viewer = await signIn();
    for (let index = 0; index < 201; index += 1) {
      const { id } = await app.userRepository.create({
        googleId: `google-${index}`,
        email: `crowd${index}@example.com`,
        username: `crowd${index}`,
        displayName: `Crowd ${index}`,
        avatar: '',
      });
      await app.userRepository.updateSharing(id, { locationSharing: true, visibility: 'public' });
      await app.userRepository.saveLocation(id, lisbon);
    }

    const map = await getData(viewer, '/map');
    assert.deepEqual([map.people?.length, map.hasMore], [200, true]);
    const search = await getData(viewer, '/search?q=@crowd');
    assert.deepEqual([search.people?.length, search.hasMore], [20, true]);
    assert.equal((await getData(viewer, '/suggestions')).people?.length, 6);
  });
});

describe('access', () => {
  const requests: Array<[method: string, path: string, body?: unknown]> = [
    ['GET', '/api/users/map'],
    ['GET', '/api/users/search?q=maya'],
    ['GET', '/api/users/suggestions'],
    ['GET', '/api/users/0123456789abcdef01234567'],
    ['PATCH', '/api/users/location-sharing', { enabled: true, visibility: 'public' }],
    ['PUT', '/api/users/location', lisbon],
    ['DELETE', '/api/users/location'],
  ];

  test('to people and locations requires a session', async () => {
    await share(maya);
    for (const [method, path, body] of requests) {
      const response = await app.openBrowser().send(method, path, { body });
      assert.equal(response.status, 401, `${method} ${path}`);
      assert.equal((await readBody(response)).data, undefined);
    }
  });

  test('from other websites cannot change a location', async () => {
    const browser = await share(maya);
    const before = structuredClone(getUser());
    for (const [method, path, body] of requests.filter(([name]) => name !== 'GET')) {
      const response = await browser.send(method, path, { body, origin: 'https://evil.example' });
      assert.equal(response.status, 403, `${method} ${path}`);
    }
    assert.deepEqual(getUser(), before);
    assert.notEqual(APP_URL, 'https://evil.example');
  });

  test('is unavailable while the database is offline', async () => {
    const browser = await signIn();
    app.database.ready = false;
    for (const [method, path, body] of requests) {
      assert.equal((await browser.send(method, path, { body })).status, 503, `${method} ${path}`);
    }
  });
});
