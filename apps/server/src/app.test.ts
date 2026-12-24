import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

const ALLOWED_ORIGIN = 'https://allowed.example';

let server: Server;
let baseUrl: string;

before(async () => {
  // Set before the app is loaded, because the configuration is read on import.
  process.env.CORS_ORIGIN = ALLOWED_ORIGIN;
  const { createApp } = await import('./app.ts');

  await new Promise<void>((resolve) => {
    server = createApp().listen(0, () => resolve());
  });
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

test('GET /api/health reports that the API is running', async () => {
  const response = await fetch(`${baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'ok',
    message: 'Vibely API is running',
  });
});

test('unknown routes return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/unknown`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    status: 'error',
    message: 'Cannot GET /api/unknown',
  });
});

test('malformed JSON bodies are rejected with a 400', async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"broken":',
  });

  assert.equal(response.status, 400);
  const body = (await response.json()) as { status: string };
  assert.equal(body.status, 'error');
});

test('CORS headers are only sent to configured origins', async () => {
  const allowed = await fetch(`${baseUrl}/api/health`, { headers: { Origin: ALLOWED_ORIGIN } });
  const denied = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://denied.example' },
  });

  assert.equal(allowed.headers.get('access-control-allow-origin'), ALLOWED_ORIGIN);
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
});
