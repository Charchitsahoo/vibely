import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { createLocationSender, hasMoved, type SendResult } from './location-sender.ts';

const INTERVAL_MS = 10_000;
const home = { latitude: 48.8566, longitude: 2.3522, accuracyKm: 0.03 };
const north = (km: number, accuracyKm = 0.03) => ({
  ...home,
  latitude: home.latitude + km / 111.32,
  accuracyKm,
});

let sent: number[];
let answer: SendResult;

const start = () =>
  createLocationSender({
    minIntervalMs: INTERVAL_MS,
    send: async ({ latitude }) => {
      sent.push(Math.round((latitude - home.latitude) * 1113.2) / 10);
      return answer;
    },
  });

/** Lets time pass, including everything that waits for a promise. */
async function wait(ms: number) {
  mock.timers.tick(ms);
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
}

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  sent = [];
  answer = { ok: true };
});

test('small and inaccurate movements do not count', () => {
  assert.equal(hasMoved(home, north(0.05)), false);
  assert.equal(hasMoved(home, north(0.2)), true);
  assert.equal(hasMoved(home, north(3, 10)), false);
  assert.equal(hasMoved(home, north(6, 10)), true);
});

test('the date line is not a long way', () => {
  const west = { latitude: 0, longitude: 179.9999, accuracyKm: 0 };
  assert.equal(hasMoved(west, { ...west, longitude: -179.9999 }), false);
});

test('duplicates are not sent again', async () => {
  const sender = start();
  sender.offer(home);
  await wait(0);
  for (let i = 0; i < 5; i += 1) {
    sender.offer(north(0.01 * i));
    await wait(INTERVAL_MS);
  }
  assert.deepEqual(sent, [0]);
});

test('fast movement is sent once per interval, with the latest position', async () => {
  const sender = start();
  for (let second = 0; second <= 20; second += 1) {
    sender.offer(north(second));
    await wait(1_000);
  }
  assert.deepEqual(sent, [0, 10, 20]);
});

test('coming back before the next update sends nothing', async () => {
  const sender = start();
  sender.offer(home);
  await wait(0);
  sender.offer(north(1));
  sender.offer(home);
  await wait(INTERVAL_MS);
  assert.deepEqual(sent, [0]);
});

test('a failed update is repeated, unless there is a newer one', async () => {
  const sender = start();
  answer = { ok: false, retryAfterMs: 2_000 };
  sender.offer(home);
  await wait(0);
  sender.offer(north(1));
  answer = { ok: true };
  await wait(1_999);
  assert.deepEqual(sent, [0]);
  await wait(1);
  assert.deepEqual(sent, [0, 1]);
});

test('a new connection gets the position at once, and nothing follows after stopping', async () => {
  const sender = start();
  sender.offer(home);
  await wait(0);
  sender.resend();
  await wait(0);
  assert.deepEqual(sent, [0, 0]);
  sender.offer(north(5));
  sender.stop();
  sender.offer(north(9));
  await wait(INTERVAL_MS * 2);
  assert.deepEqual(sent, [0, 0]);
});
