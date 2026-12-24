import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DEFAULT_PORT = 5000;
const DEFAULT_CORS_ORIGIN = 'http://localhost:5173';

// The .env file lives at the repository root and is shared by all workspaces.
// Variables already set by the host take precedence over the file.
const envFile = fileURLToPath(new URL('../../../../.env', import.meta.url));
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

function parsePort(value: string | undefined): number {
  if (!value) return DEFAULT_PORT;

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer between 1 and 65535, received "${value}"`);
  }
  return port;
}

function parseOrigins(value: string | undefined): string[] {
  return (value || DEFAULT_CORS_ORIGIN)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const env = {
  port: parsePort(process.env.PORT),
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
};
