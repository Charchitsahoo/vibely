import mongoose from 'mongoose';
import { FriendshipModel } from '../models/friendship.model.ts';
import { MessageModel } from '../models/message.model.ts';
import { NotificationModel } from '../models/notification.model.ts';
import { SessionModel } from '../models/session.model.ts';
import { UserModel } from '../models/user.model.ts';

const RETRY_DELAYS_MS = [2_000, 5_000, 15_000, 30_000];

let indexesReady = false;

/** True when queries can run and the unique indexes that protect accounts exist. */
export function isDatabaseReady(): boolean {
  return indexesReady && mongoose.connection.readyState === mongoose.STATES.connected;
}

/** Addresses copied from Atlas usually leave out the database name. */
function getDefaultName(uri: string): string | undefined {
  return /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri) ? undefined : 'vibely';
}

/** Connects once and prepares the indexes. Rejects if either of them fails. */
export async function openDatabase(uri: string, databaseName = getDefaultName(uri)): Promise<void> {
  await mongoose.connect(uri, {
    ...(databaseName && { dbName: databaseName }),
    // Fail straight away when offline instead of holding requests open.
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
    // A connection that silently died must not keep requests waiting forever.
    socketTimeoutMS: 30_000,
    // Indexes are created below, where a failure can be reported and retried.
    autoCreate: false,
    autoIndex: false,
  });
  const models = [UserModel, SessionModel, FriendshipModel, MessageModel, NotificationModel];
  await Promise.all(models.map((model) => model.createIndexes()));
  indexesReady = true;
}

/**
 * Connects to MongoDB and keeps trying until it succeeds, so the API can start while
 * the database is unreachable. After that the driver reconnects by itself.
 */
export async function connectDatabase(uri: string): Promise<void> {
  mongoose.connection.on('disconnected', () => {
    if (indexesReady) console.warn('Lost the connection to MongoDB');
  });
  mongoose.connection.on('reconnected', () => console.log('Reconnected to MongoDB'));

  for (let attempt = 0; !indexesReady; attempt += 1) {
    try {
      await openDatabase(uri);
      console.log('Connected to MongoDB');
    } catch (error) {
      const delay = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]!;
      const reason = error instanceof Error ? error.message : 'unknown error';
      console.error(`Unable to connect to MongoDB: ${reason}. Retrying in ${delay / 1000} s.`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export async function disconnectDatabase(): Promise<void> {
  indexesReady = false;
  await mongoose.disconnect();
}
