import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import type { GoogleProfile } from './services/google.service.ts';
import { maya, startTestApp } from './testing/test-app.ts';
import { openSocket, sleep } from './testing/test-socket.ts';
import type { Visibility } from './types/user.ts';

type App = Awaited<ReturnType<typeof startTestApp>>;
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const profile = (name: string): GoogleProfile => ({
  googleId: `google-${name}`,
  email: `${name}@example.com`,
  name,
  picture: '',
});
const lisbon = { latitude: 38.7223, longitude: -9.1393 };
const QUIET_MS = 60;

let app: App;
let sockets: Array<ReturnType<typeof openSocket>>;

beforeEach(async () => {
  app = await startTestApp({}, { graceMs: 50, minUpdateIntervalMs: 0 });
  sockets = [];
});

afterEach(async () => {
  for (const { close } of sockets) close();
  await app.close();
});

/** Signs in with a connection, and shares a spot. */
async function join(who: GoogleProfile, visibility: Visibility = 'public') {
  const browser = app.openBrowser();
  await browser.signIn(who);
  await browser.send('PATCH', '/api/users/location-sharing', {
    body: { enabled: true, visibility },
  });
  await browser.send('PUT', '/api/users/location', { body: lisbon });
  const socket = openSocket(app.baseUrl, { cookies: browser.cookies });
  sockets.push(socket);
  await socket.next('presence:update');
  await sleep(10);

  async function call(method: string, path: string, body?: unknown) {
    const response = await browser.send(method, `/api${path}`, { body });
    const json = (await response.json()) as Json;
    return { status: response.status, data: json.data as Json, message: json.message as string };
  }
  const { data } = await call('GET', '/auth/me');
  return { id: data.user.id as string, browser, call, ...socket };
}

type Member = Awaited<ReturnType<typeof join>>;

async function befriend(a: Member, b: Member) {
  assert.equal((await a.call('POST', '/friends/requests', { userId: b.id })).status, 200);
  assert.equal((await b.call('POST', `/friends/requests/${a.id}/accept`)).status, 200);
  await Promise.all([a, b].map(({ next }) => next('friends:changed')));
  await Promise.all([a, b].map(({ next }) => next('friends:changed')));
}

async function startFriends() {
  const [a, b] = [await join(maya), await join(profile('leo'))];
  await befriend(a, b);
  await sleep(QUIET_MS);
  for (const { messages } of [a, b]) messages.length = 0;
  return [a, b] as const;
}

const ids = (people: Json[]) => people.map(({ id }) => id);

describe('friends', () => {
  test('are made with a request and an answer', async () => {
    const [a, b] = [await join(maya), await join(profile('leo'))];
    const sent = await a.call('POST', '/friends/requests', { userId: b.id });
    assert.deepEqual(ids(sent.data.outgoing), [b.id]);
    const { notification, unread } = (await b.next('notification:new')) as Json;
    assert.deepEqual(
      [notification.kind, notification.person.id, notification.person.location, unread],
      ['friend-request', a.id, null, 1],
    );
    assert.deepEqual(ids((await b.call('GET', '/friends')).data.incoming), [a.id]);

    // Only the person who was asked can accept.
    assert.equal((await a.call('POST', `/friends/requests/${b.id}/accept`)).status, 404);
    const accepted = await b.call('POST', `/friends/requests/${a.id}/accept`);
    assert.deepEqual(ids(accepted.data.friends), [a.id]);
    assert.equal(((await a.next('notification:new')) as Json).notification.kind, 'friend-accepted');
    assert.equal((await b.call('GET', '/notifications')).data.unread, 0);
    assert.equal((await b.call('POST', `/friends/requests/${a.id}/accept`)).status, 404);
  });

  test('are made at once when both have asked', async () => {
    const [a, b] = [await join(maya), await join(profile('leo'))];
    await a.call('POST', '/friends/requests', { userId: b.id });
    const { data } = await b.call('POST', '/friends/requests', { userId: a.id });
    assert.deepEqual(ids(data.friends), [a.id]);
  });

  test('a declined request cannot be repeated, but the other person can ask', async () => {
    const [a, b] = [await join(maya), await join(profile('leo'))];
    await a.call('POST', '/friends/requests', { userId: b.id });
    const declined = await b.call('DELETE', `/friends/requests/${a.id}`);
    assert.deepEqual(declined.data, { friends: [], incoming: [], outgoing: [] });
    assert.equal((await a.call('POST', '/friends/requests', { userId: b.id })).status, 409);
    const { data } = await b.call('POST', '/friends/requests', { userId: a.id });
    assert.deepEqual(ids(data.outgoing), [a.id]);
  });

  test('requests can be taken back, and friends removed', async () => {
    const [a, b] = [await join(maya), await join(profile('leo'))];
    await a.call('POST', '/friends/requests', { userId: b.id });
    await a.call('DELETE', `/friends/requests/${b.id}`);
    assert.deepEqual((await b.call('GET', '/friends')).data.incoming, []);
    assert.equal((await b.call('GET', '/notifications')).data.unread, 0);

    await befriend(a, b);
    assert.deepEqual((await b.call('DELETE', `/friends/${a.id}`)).data.friends, []);
    assert.deepEqual((await a.call('GET', '/friends')).data.friends, []);
    assert.equal((await a.call('DELETE', `/friends/${b.id}`)).status, 404);
  });

  test('requests to yourself, hidden people and unknown IDs are refused', async () => {
    const a = await join(maya);
    const hidden = await join(profile('leo'), 'hidden');
    const unknown = await a.call('POST', '/friends/requests', { userId: 'f'.repeat(24) });
    const secret = await a.call('POST', '/friends/requests', { userId: hidden.id });
    assert.equal(secret.status, 404);
    assert.equal(secret.message, unknown.message);
    assert.equal((await a.call('POST', '/friends/requests', { userId: a.id })).status, 400);
    for (const userId of ['nope', { $ne: '' }, undefined]) {
      assert.equal((await a.call('POST', '/friends/requests', { userId })).status, 400);
    }
  });

  test('see someone who is only visible to friends, until the friendship ends', async () => {
    const a = await join(maya);
    const b = await join(profile('leo'));
    const stranger = await join(profile('ada'));
    await befriend(a, b);
    const setVisibility = (visibility: Visibility) =>
      b.call('PATCH', '/users/location-sharing', { visibility });
    const isOnMapOf = async (viewer: Member) =>
      ids((await viewer.call('GET', '/users/map')).data.people).includes(b.id);
    await sleep(QUIET_MS);
    for (const { messages } of [a, stranger]) messages.length = 0;

    await setVisibility('friends');
    assert.equal(await isOnMapOf(a), true);
    assert.equal(await isOnMapOf(stranger), false);
    await sleep(QUIET_MS);
    assert.ok(!a.getEvents().includes('presence:offline'));
    assert.ok(stranger.getEvents().includes('presence:offline'));

    // Hidden also means hidden from friends, but they stay in the list.
    await setVisibility('hidden');
    assert.equal((await a.next('presence:offline')).id, b.id);
    assert.equal(await isOnMapOf(a), false);
    const [friend] = (await a.call('GET', '/friends')).data.friends;
    assert.deepEqual([friend.id, friend.location], [b.id, null]);

    await setVisibility('friends');
    await a.next('presence:online');
    a.messages.length = 0;
    await b.call('DELETE', `/friends/${a.id}`);
    assert.ok(!ids((await a.next('presence:update')).people as Json[]).includes(b.id));
    assert.equal(await isOnMapOf(a), false);
    assert.equal((await a.call('GET', `/users/${b.id}`)).status, 404);

    // Nothing arrives any more.
    a.messages.length = 0;
    await b.call('PUT', '/users/location', { latitude: 41, longitude: -8 });
    await b.call('POST', '/interactions/actions', { action: 'jump' });
    await sleep(QUIET_MS);
    assert.deepEqual(a.getEvents(), []);
  });
});

describe('private chat', () => {
  test('delivers messages at once and keeps them', async () => {
    const [a, b] = await startFriends();
    const sent = await a.call('POST', `/chats/${b.id}/messages`, { text: '  Hi Leo!\n\n\n\n👋 ' });
    assert.equal(sent.status, 201);
    assert.equal(sent.data.message.text, 'Hi Leo!\n\n👋');
    for (const person of [a, b]) {
      assert.deepEqual((await person.next('message:new')).message, sent.data.message);
    }
    assert.equal(((await b.next('notification:new')) as Json).notification.kind, 'message');

    await a.call('POST', `/chats/${b.id}/messages`, { text: 'Are you there?' });
    const [conversation] = (await b.call('GET', '/chats')).data.conversations;
    assert.deepEqual(
      [conversation.userId, conversation.unread, conversation.lastMessage.text],
      [a.id, 2, 'Are you there?'],
    );
    assert.equal((await b.call('GET', '/notifications')).data.unread, 1, 'one per conversation');

    await b.call('POST', `/chats/${a.id}/read`);
    assert.equal((await b.next('messages:read')).id, a.id);
    assert.equal((await b.call('GET', '/chats')).data.conversations[0].unread, 0);
    assert.equal((await b.call('GET', '/notifications')).data.unread, 0);
    const { messages, hasMore } = (await b.call('GET', `/chats/${a.id}/messages`)).data;
    assert.deepEqual(
      messages.map(({ text }: Json) => text),
      ['Hi Leo!\n\n👋', 'Are you there?'],
    );
    assert.equal(hasMore, false);
  });

  test('a message counts as sent even if the notification fails', async () => {
    const [a, b] = await startFriends();
    app.notificationRepository.add = () => Promise.reject(new Error('storage is full'));
    const { status } = await a.call('POST', `/chats/${b.id}/messages`, { text: 'Once' });
    assert.equal(status, 201);
    assert.ok(await b.next('message:new'));
    assert.equal(app.messages.length, 1);
  });

  test('is closed to everyone else', async () => {
    const [a, b] = await startFriends();
    const eve = await join(profile('eve'));
    await a.call('POST', `/chats/${b.id}/messages`, { text: 'A secret' });

    for (const { id } of [a, b]) {
      const attempts = await Promise.all([
        eve.call('GET', `/chats/${id}/messages`),
        eve.call('POST', `/chats/${id}/messages`, { text: 'Hello' }),
        eve.call('POST', `/chats/${id}/read`),
      ]);
      assert.deepEqual(
        attempts.map(({ status }) => status),
        [403, 403, 403],
      );
    }
    assert.deepEqual((await eve.call('GET', '/chats')).data.conversations, []);
    eve.socket.emit('chat:typing', { to: a.id });
    await sleep(QUIET_MS);
    assert.ok(!eve.getEvents().some((event) => event.startsWith('message')));
    assert.ok(!a.getEvents().includes('chat:typing'));
    assert.equal(app.messages.length, 1);

    // It also closes when the friendship ends.
    await b.call('DELETE', `/friends/${a.id}`);
    assert.equal((await a.call('GET', `/chats/${b.id}/messages`)).status, 403);
    assert.equal((await a.call('POST', `/chats/${b.id}/messages`, { text: 'x' })).status, 403);
  });

  test('checks messages, and slows down floods', async () => {
    const [a, b] = await startFriends();
    const send = (body: unknown) => a.call('POST', `/chats/${b.id}/messages`, body);
    const bad = [{}, { text: '' }, { text: ' \u200b ' }, { text: 5 }, { text: 'x'.repeat(1001) }];
    for (const body of [...bad, { text: 'x', senderId: b.id }]) {
      assert.equal((await send(body)).status, 400, JSON.stringify(body).slice(0, 40));
    }
    const statuses = [];
    for (let i = 0; i < 40; i += 1) statuses.push((await send({ text: `${i}` })).status);
    assert.equal(statuses.filter((status) => status === 201).length, 34);
    assert.equal(statuses.at(-1), 429);
  });

  test('loads long conversations in pages', async () => {
    const [a, b] = await startFriends();
    for (let i = 1; i <= 45; i += 1) await app.messageRepository.create(a.id, b.id, `${i}`);
    const path = `/chats/${a.id}/messages`;
    const first = (await b.call('GET', path)).data;
    assert.deepEqual(
      [first.messages.length, first.messages[0].text, first.hasMore],
      [40, '6', true],
    );
    const second = (await b.call('GET', `${path}?before=${first.messages[0].id}`)).data;
    assert.deepEqual([second.messages.length, second.messages[0].text], [5, '1']);
    assert.equal(second.hasMore, false);
  });

  test('shows a friend who is typing', async () => {
    const [a, b] = await startFriends();
    for (const input of [undefined, {}, { to: 5 }]) a.socket.emit('chat:typing', input);
    for (let i = 0; i < 5; i += 1) a.socket.emit('chat:typing', { to: b.id });
    assert.equal((await b.next('chat:typing')).id, a.id);
    await sleep(QUIET_MS);
    assert.ok(!b.getEvents().includes('chat:typing'), 'at most once per second');
  });
});

describe('avatars, reactions and gifts', () => {
  test('an action is shown to everyone who can see the person', async () => {
    const [a, b] = [await join(maya), await join(profile('leo'))];
    for (const action of ['wave', 'dance', 'jump', 'celebrate']) {
      assert.equal((await a.call('POST', '/interactions/actions', { action })).status, 200);
      for (const { next } of [a, b]) {
        const message = await next('avatar:action');
        assert.deepEqual([message.id, message.action], [a.id, action]);
      }
    }
    assert.equal((await a.call('POST', '/interactions/actions', { action: 'fly' })).status, 400);

    await a.call('PATCH', '/users/location-sharing', { visibility: 'hidden' });
    b.messages.length = 0;
    await a.call('POST', '/interactions/actions', { action: 'dance' });
    await sleep(QUIET_MS);
    assert.ok(!b.getEvents().includes('avatar:action'));
  });

  test('gifts and reactions reach the recipient, and nobody else', async () => {
    const [a, b] = [await join(maya), await join(profile('leo'))];
    const other = await join(profile('ada'));
    const gift = { userId: b.id, kind: 'gift', item: 'rose' };
    assert.equal((await a.call('POST', '/interactions', gift)).status, 200);
    for (const { next } of [a, b]) {
      const { from, to, kind, item } = (await next('interaction:new')) as Json;
      assert.deepEqual(
        [from.id, from.location, to, kind, item],
        [a.id, null, b.id, 'gift', 'rose'],
      );
    }
    await a.call('POST', '/interactions', gift);
    await a.call('POST', '/interactions', { userId: b.id, kind: 'reaction', item: 'heart' });
    const { notifications, unread } = (await b.call('GET', '/notifications')).data;
    assert.equal(unread, 2);
    assert.deepEqual(
      notifications.map(({ kind, item, count }: Json) => [kind, item, count]),
      [
        ['reaction', 'heart', 1],
        ['gift', 'rose', 2],
      ],
    );
    assert.ok(!other.getEvents().includes('interaction:new'));
  });

  test('cannot be sent to hidden people, to yourself, or as anything else', async () => {
    const a = await join(maya);
    const hidden = await join(profile('leo'), 'hidden');
    const send = async (body: object) => (await a.call('POST', '/interactions', body)).status;
    const gift = { userId: hidden.id, kind: 'gift', item: 'rose' };
    assert.equal(await send(gift), 404);
    assert.equal(await send({ ...gift, userId: a.id }), 400);
    assert.equal(await send({ ...gift, item: 'heart' }), 400);
    assert.equal(await send({ ...gift, price: 5 }), 400);
    const statuses = [];
    for (let i = 0; i < 30; i += 1) statuses.push(await send(gift));
    assert.equal(statuses.at(-1), 429);
  });
});

test('notifications can be read one by one or all at once, only by their owner', async () => {
  const [a, b] = [await join(maya), await join(profile('leo'))];
  for (const item of ['rose', 'cake', 'teddy']) {
    await a.call('POST', '/interactions', { userId: b.id, kind: 'gift', item });
  }
  const read = async () => (await b.call('GET', '/notifications')).data;
  const [latest] = (await read()).notifications;
  await a.call('POST', '/notifications/read', { id: latest.id });
  assert.equal((await read()).unread, 3);
  await b.call('POST', '/notifications/read', { id: latest.id });
  await b.next('notifications:read');
  assert.equal((await read()).unread, 2);
  await b.call('POST', '/notifications/read', {});
  assert.equal((await read()).unread, 0);
  assert.equal((await read()).notifications.length, 3);
});

test('every response has security headers', async () => {
  const { headers } = await app.openBrowser().send('GET', '/api/health');
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.match(headers.get('content-security-policy') ?? '', /default-src 'none'/);
  assert.equal(headers.get('x-powered-by'), null);
});

test('nothing works without a session, or from another website', async () => {
  const visitor = app.openBrowser();
  const id = 'f'.repeat(24);
  const requests = [
    ['GET', '/api/friends'],
    ['POST', '/api/friends/requests'],
    ['POST', `/api/friends/requests/${id}/accept`],
    ['DELETE', `/api/friends/requests/${id}`],
    ['DELETE', `/api/friends/${id}`],
    ['GET', '/api/chats'],
    ['GET', `/api/chats/${id}/messages`],
    ['POST', `/api/chats/${id}/messages`],
    ['POST', `/api/chats/${id}/read`],
    ['GET', '/api/notifications'],
    ['POST', '/api/notifications/read'],
    ['POST', '/api/interactions'],
    ['POST', '/api/interactions/actions'],
  ] as const;
  for (const [method, path] of requests) {
    assert.equal((await visitor.send(method, path)).status, 401, path);
    if (method === 'GET') continue;
    const foreign = await visitor.send(method, path, { origin: 'https://evil.example' });
    assert.equal(foreign.status, 403, path);
  }
});
