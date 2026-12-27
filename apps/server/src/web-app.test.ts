import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { startTestApp } from './testing/test-app.ts';

let app: Awaited<ReturnType<typeof startTestApp>>;
let directory: string;

before(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'vibely-web-'));
  await mkdir(path.join(directory, 'assets'));
  await writeFile(path.join(directory, 'index.html'), '<title>Vibely</title>');
  await writeFile(path.join(directory, 'assets', 'app-1a2b.js'), 'start();');
  app = await startTestApp({ webDirectory: directory });
});

after(async () => {
  await app.close();
  await rm(directory, { recursive: true });
});

const get = (address: string) => fetch(`${app.baseUrl}${address}`);

test('answers every page with the web app, and always asks for the latest version', async () => {
  for (const page of ['/', '/dashboard', '/messages/694b1f0c8e2a4d5f9c3b7a10']) {
    const response = await get(page);
    assert.equal(response.status, 200, page);
    assert.match(await response.text(), /Vibely/);
    assert.equal(response.headers.get('cache-control'), 'no-cache');
    assert.equal(response.headers.get('content-security-policy'), "frame-ancestors 'none'");
  }
});

test('lets browsers keep files whose name changes with their content', async () => {
  const response = await get('/assets/app-1a2b.js');
  assert.match(response.headers.get('cache-control') ?? '', /max-age=31536000, immutable/);
  assert.equal((await get('/assets/old-9z.js')).status, 404);
});

test('keeps the API and everything outside the folder apart', async () => {
  const missing = await get('/api/nothing-here');
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get('content-type') ?? '', /json/);
  const outside = await get('/..%2f..%2fpackage.json');
  assert.doesNotMatch(await outside.text(), /dependencies/);
});
