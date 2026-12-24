import { createApp } from './app.ts';
import { connectDatabase, disconnectDatabase, isDatabaseReady } from './config/database.ts';
import { loadEnv } from './config/env.ts';
import { mongoPeopleRepository } from './repositories/people.repository.ts';
import { mongoSessionRepository } from './repositories/session.repository.ts';
import { mongoUserRepository } from './repositories/user.repository.ts';
import { createGoogleAuth } from './services/google.service.ts';

const env = loadEnv();

const google = env.google
  ? createGoogleAuth({
      ...env.google,
      redirectUri: `${env.appUrl}/api/auth/google/callback`,
    })
  : null;

const app = createApp({
  appUrl: env.appUrl,
  corsOrigins: env.corsOrigins,
  google,
  isDatabaseReady,
  peopleRepository: mongoPeopleRepository,
  sessionRepository: mongoSessionRepository,
  trustedProxies: env.trustedProxies,
  userRepository: mongoUserRepository,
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

function shutDown(): void {
  server.close(() => {
    void disconnectDatabase().finally(() => process.exit(0));
  });
  server.closeIdleConnections();
}

process.once('SIGINT', shutDown);
process.once('SIGTERM', shutDown);
