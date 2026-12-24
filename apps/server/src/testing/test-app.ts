import type { AddressInfo } from 'node:net';
import { type AppOptions, createApp } from '../app.ts';
import { type RealtimeOptions, startRealtime } from '../realtime/index.ts';
import { createServices } from '../services/index.ts';
import type { GoogleAuth, GoogleProfile } from '../services/google.service.ts';
import { createMemoryRepositories } from './memory-repositories.ts';

export const APP_URL = 'http://localhost:5173';

export const maya: GoogleProfile = {
  googleId: 'google-maya',
  email: 'maya@example.com',
  name: 'Maya Rao',
  picture: 'https://images.example/maya.png',
};

interface RequestOptions {
  body?: unknown;
  /** Set to null to leave the Origin header out. */
  origin?: string | null;
}

/** Runs the API on a free port with in-memory storage and a scripted Google. */
export async function startTestApp(
  overrides: Partial<AppOptions> = {},
  realtimeOverrides: Partial<RealtimeOptions> = {},
) {
  const appUrl = overrides.appUrl ?? APP_URL;
  const memory = createMemoryRepositories();
  const services = createServices(memory);
  const database = { ready: true };
  const script = { profile: maya as GoogleProfile | Error, calls: 0 };

  const google: GoogleAuth = {
    getAuthorizationUrl: ({ state }) => `https://google.example/auth?state=${state}`,
    async getProfile() {
      script.calls += 1;
      if (script.profile instanceof Error) throw script.profile;
      return script.profile;
    },
  };

  const app = createApp({
    appUrl,
    corsOrigins: [appUrl],
    google,
    isDatabaseReady: () => database.ready,
    services,
    trustedProxies: 0,
    ...overrides,
  });
  const server = app.listen(0);
  const realtime = startRealtime(server, {
    appUrl,
    isDatabaseReady: () => database.ready,
    services,
    trustedProxies: 0,
    ...realtimeOverrides,
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;

  /** Keeps cookies between requests, like a browser does. */
  function openBrowser() {
    const cookies = new Map<string, string>();

    async function send(method: string, path: string, options: RequestOptions = {}) {
      const { body, origin = method === 'GET' ? null : appUrl } = options;
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        redirect: 'manual',
        headers: {
          ...(cookies.size > 0 && {
            Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
          }),
          ...(origin !== null && { Origin: origin }),
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });
      for (const header of response.headers.getSetCookie()) {
        const [, name = '', value = ''] = /^([^=]+)=([^;]*)/.exec(header) ?? [];
        if (value) cookies.set(name, value);
        else cookies.delete(name);
      }
      return response;
    }

    /** Opens Google and returns the address Google sends the browser back to. */
    async function startSignIn(answer: Record<string, string> = { code: 'one-time-code' }) {
      const response = await send('GET', '/api/auth/google');
      const state = new URL(response.headers.get('location')!).searchParams.get('state')!;
      return `/api/auth/google/callback?${new URLSearchParams({ ...answer, state })}`;
    }

    async function signIn(profile: GoogleProfile | Error = maya) {
      script.profile = profile;
      return send('GET', await startSignIn());
    }

    return { cookies, send, signIn, startSignIn };
  }

  return {
    ...memory,
    baseUrl,
    close: () => realtime.close(),
    database,
    openBrowser,
    /** The server's side of every open connection. */
    realtimeSockets: () => realtime.sockets.values(),
    script,
  };
}

export interface ApiBody {
  status: string;
  message?: string;
  errors?: Record<string, string>;
  data?: {
    user: Record<string, unknown>;
    people?: Array<Record<string, unknown>>;
    hasMore?: boolean;
  };
}

export async function readBody(response: Response): Promise<ApiBody> {
  return (await response.json()) as ApiBody;
}
