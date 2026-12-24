import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readBody, startTestApp } from './testing/test-app.ts';

const ALLOWED_ORIGIN = 'https://allowed.example';

let app: Awaited<ReturnType<typeof startTestApp>>;

before(async () => {
  app = await startTestApp({ corsOrigins: [ALLOWED_ORIGIN] });
});

after(() => app.close());

test('GET /api/health reports that the API is running', async () => {
  const response = await fetch(`${app.baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'ok',
    message: 'Vibely API is running',
  });
});

test('unknown routes return a JSON 404', async () => {
  const response = await fetch(`${app.baseUrl}/api/unknown`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    status: 'error',
    message: 'Cannot GET /api/unknown',
  });
});

test('malformed JSON bodies are rejected with a 400', async () => {
  const response = await fetch(`${app.baseUrl}/api/health`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"broken":',
  });

  assert.equal(response.status, 400);
  assert.equal((await readBody(response)).status, 'error');
});

test('CORS headers are only sent to configured origins, and never allow cookies', async () => {
  const allowed = await fetch(`${app.baseUrl}/api/health`, { headers: { Origin: ALLOWED_ORIGIN } });
  const denied = await fetch(`${app.baseUrl}/api/health`, {
    headers: { Origin: 'https://denied.example' },
  });

  assert.equal(allowed.headers.get('access-control-allow-origin'), ALLOWED_ORIGIN);
  assert.equal(allowed.headers.get('access-control-allow-credentials'), null);
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
});
