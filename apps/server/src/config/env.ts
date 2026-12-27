import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DEFAULT_PORT = 5000;
const DEFAULT_WEB_ADDRESS = 'http://localhost:5173';

export interface Env {
  port: number;
  /** Address people open in their browser. Cookies and redirects depend on it. */
  appUrl: string;
  corsOrigins: string[];
  /** How many reverse proxies stand between the browser and this API. */
  trustedProxies: number;
  production: boolean;
  mongodbUri: string | undefined;
  google: { clientId: string; clientSecret: string } | undefined;
}

function parseInteger(name: string, value: string | undefined, fallback: number, max: number) {
  if (!value) return fallback;

  const number = Number(value);
  const min = name === 'PORT' ? 1 : 0;
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}, received "${value}"`);
  }
  return number;
}

function parseAppUrl(value: string | undefined, production: boolean): string {
  const url = URL.parse(value || DEFAULT_WEB_ADDRESS);
  if (!url || !/^https?:$/.test(url.protocol)) {
    throw new Error(`APP_URL must be a full web address, received "${value}"`);
  }
  if (production && url.protocol !== 'https:') {
    throw new Error('APP_URL must start with https:// in production');
  }
  return url.origin;
}

function parseOrigins(value: string | undefined, appUrl: string): string[] {
  return (value || appUrl)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parseGoogle(clientId: string | undefined, clientSecret: string | undefined) {
  if (!clientId && !clientSecret) return undefined;
  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together');
  }
  return { clientId, clientSecret };
}

export function readEnv(source: NodeJS.ProcessEnv): Env {
  const production = source.NODE_ENV === 'production';
  // Render sets the second one to the address it has assigned.
  const appUrl = parseAppUrl(source.APP_URL || source.RENDER_EXTERNAL_URL, production);
  return {
    port: parseInteger('PORT', source.PORT, DEFAULT_PORT, 65535),
    appUrl,
    corsOrigins: parseOrigins(source.CORS_ORIGIN, appUrl),
    trustedProxies: parseInteger('TRUSTED_PROXIES', source.TRUSTED_PROXIES, 0, 10),
    production,
    mongodbUri: source.MONGODB_URI || undefined,
    google: parseGoogle(source.GOOGLE_CLIENT_ID, source.GOOGLE_CLIENT_SECRET),
  };
}

/**
 * Reads the configuration. The .env file lives at the repository root and is shared by
 * all workspaces. Variables already set by the host take precedence over the file.
 */
export function loadEnv(): Env {
  const envFile = fileURLToPath(new URL('../../../../.env', import.meta.url));
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  return readEnv(process.env);
}
