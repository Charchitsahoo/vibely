import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readEnv } from './env.ts';

test('has working defaults for local development', () => {
  assert.deepEqual(readEnv({}), {
    port: 5000,
    appUrl: 'http://localhost:5173',
    corsOrigins: ['http://localhost:5173'],
    trustedProxies: 0,
    production: false,
    mongodbUri: undefined,
    google: undefined,
  });
});

test('reads every setting', () => {
  const env = readEnv({
    NODE_ENV: 'production',
    PORT: '8080',
    APP_URL: 'https://vibely.example/',
    CORS_ORIGIN: 'https://a.example, https://b.example',
    TRUSTED_PROXIES: '2',
    MONGODB_URI: 'mongodb://db.example/vibely',
    GOOGLE_CLIENT_ID: 'id',
    GOOGLE_CLIENT_SECRET: 'secret',
  });
  assert.deepEqual(env, {
    port: 8080,
    appUrl: 'https://vibely.example',
    corsOrigins: ['https://a.example', 'https://b.example'],
    trustedProxies: 2,
    production: true,
    mongodbUri: 'mongodb://db.example/vibely',
    google: { clientId: 'id', clientSecret: 'secret' },
  });
});

test('uses the address assigned by the host unless there is another one', () => {
  const RENDER_EXTERNAL_URL = 'https://vibely.onrender.com';
  assert.equal(readEnv({ RENDER_EXTERNAL_URL }).appUrl, RENDER_EXTERNAL_URL);
  const APP_URL = 'https://vibely.example';
  assert.equal(readEnv({ APP_URL, RENDER_EXTERNAL_URL }).appUrl, APP_URL);
});

test('only trusts the web app when no other origins are set', () => {
  const { corsOrigins } = readEnv({ APP_URL: 'https://vibely.example' });
  assert.deepEqual(corsOrigins, ['https://vibely.example']);
});

test('refuses settings that would fail later or be unsafe', () => {
  assert.throws(() => readEnv({ PORT: '0' }), /PORT/);
  assert.throws(() => readEnv({ PORT: 'abc' }), /PORT/);
  assert.throws(() => readEnv({ APP_URL: 'vibely.example' }), /APP_URL/);
  assert.throws(() => readEnv({ APP_URL: 'http://a.example', NODE_ENV: 'production' }), /https/);
  assert.throws(() => readEnv({ GOOGLE_CLIENT_ID: 'id' }), /set together/);
});
