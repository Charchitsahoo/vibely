import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { connectDatabase, disconnectDatabase, isDatabaseReady } from './config/database.ts';
import { loadEnv } from './config/env.ts';
import { startRealtime } from './realtime/index.ts';
import { mongoFriendRepository } from './repositories/friend.repository.ts';
import { mongoMessageRepository } from './repositories/message.repository.ts';
import { mongoNotificationRepository } from './repositories/notification.repository.ts';
import { mongoPeopleRepository } from './repositories/people.repository.ts';
import { mongoSessionRepository } from './repositories/session.repository.ts';
import { mongoUserRepository } from './repositories/user.repository.ts';
import { createGoogleAuth } from './services/google.service.ts';
import { createServices } from './services/index.ts';

/** Hosts stop a program the hard way if it takes longer than this. */
const SHUTDOWN_LIMIT_MS = 8_000;

const env = loadEnv();

const google = env.google
  ? createGoogleAuth({
      ...env.google,
      redirectUri: `${env.appUrl}/api/auth/google/callback`,
    })
  : null;

const services = createServices({
  friendRepository: mongoFriendRepository,
  messageRepository: mongoMessageRepository,
  notificationRepository: mongoNotificationRepository,
  peopleRepository: mongoPeopleRepository,
  sessionRepository: mongoSessionRepository,
  userRepository: mongoUserRepository,
});

/** During development, Vite delivers the web app. */
const webDirectory = env.production
  ? fileURLToPath(new URL('../../web/dist', import.meta.url))
  : undefined;
if (webDirectory && !existsSync(webDirectory)) {
  console.error('The web app has not been built. Run npm run build first.');
  process.exit(1);
}

const app = createApp({
  appUrl: env.appUrl,
  corsOrigins: env.corsOrigins,
  google,
  isDatabaseReady,
  services,
  trustedProxies: env.trustedProxies,
  webDirectory,
});

const server = app.listen(env.port, (error) => {
  if (error) {
    console.error(`Unable to start the API on port ${env.port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Vibely API listening on http://localhost:${env.port}`);

  const missing = [
    ...(env.mongodbUri ? [] : ['MONGODB_URI']),
    ...(env.google ? [] : ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']),
  ];
  if (missing.length > 0) {
    console.warn(`Sign-in is turned off. Missing in .env: ${missing.join(', ')}`);
    console.warn('See docs/account-setup.md for how to get the values.');
  }
  if (env.mongodbUri) void connectDatabase(env.mongodbUri);
});

const realtime = startRealtime(server, {
  appUrl: env.appUrl,
  isDatabaseReady,
  services,
  trustedProxies: env.trustedProxies,
});

function shutDown(): void {
  setTimeout(() => process.exit(1), SHUTDOWN_LIMIT_MS).unref();
  void realtime
    .close()
    .then(disconnectDatabase)
    .finally(() => process.exit(0));
  server.closeIdleConnections();
}

process.once('SIGINT', shutDown);
process.once('SIGTERM', shutDown);
