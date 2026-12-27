/**
 * Runs the repository tests against the MongoDB deployment in .env:
 *
 *   npm run test:database --workspace apps/server
 *
 * Everything happens in a separate database, which is emptied afterwards.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import mongoose, { Types } from 'mongoose';
import { disconnectDatabase, isDatabaseReady, openDatabase } from '../config/database.ts';
import { loadEnv } from '../config/env.ts';
import { FriendshipModel } from '../models/friendship.model.ts';
import { MessageModel } from '../models/message.model.ts';
import { NotificationModel } from '../models/notification.model.ts';
import { SessionModel } from '../models/session.model.ts';
import { UserModel } from '../models/user.model.ts';
import { mongoFriendRepository } from '../repositories/friend.repository.ts';
import { latestMessages, mongoMessageRepository } from '../repositories/message.repository.ts';
import { mongoNotificationRepository } from '../repositories/notification.repository.ts';
import { mongoPeopleRepository } from '../repositories/people.repository.ts';
import { mongoSessionRepository } from '../repositories/session.repository.ts';
import { mongoUserRepository } from '../repositories/user.repository.ts';
import { getPair } from '../types/social.ts';
import { testRepositories } from './repository-contract.ts';

const TEST_DATABASE = 'vibely_check';

const { mongodbUri } = loadEnv();
if (!mongodbUri) throw new Error('Set MONGODB_URI in .env first. See docs/account-setup.md.');

describe('MongoDB repositories', () => {
  before(async () => {
    await openDatabase(mongodbUri, TEST_DATABASE);
    assert.equal(mongoose.connection.name, TEST_DATABASE);
  });

  after(async () => {
    // Never delete anything outside the database used by these tests.
    if (isDatabaseReady() && mongoose.connection.name === TEST_DATABASE) {
      const models = [UserModel, SessionModel, FriendshipModel, MessageModel, NotificationModel];
      for (const { collection } of models) await collection.drop();
    }
    await disconnectDatabase();
  });

  test('is ready, with all indexes in place', async () => {
    assert.equal(isDatabaseReady(), true);

    const userIndexes = await UserModel.listIndexes();
    const unique = userIndexes.filter((index) => index.unique).map((index) => index.name);
    assert.deepEqual(unique.sort(), ['email_1', 'googleId_1', 'username_1']);
    assert.ok(userIndexes.some((index) => index.key.location === '2dsphere'));

    const friendshipIndexes = await FriendshipModel.listIndexes();
    assert.ok(friendshipIndexes.some((index) => index.unique && index.key.pair));
    const notificationIndexes = await NotificationModel.listIndexes();
    assert.ok(notificationIndexes.some((index) => index.expireAfterSeconds));

    const sessionIndexes = await SessionModel.listIndexes();
    assert.ok(sessionIndexes.some((index) => index.expireAfterSeconds === 0));
  });

  test('lists conversations without reading every message', async () => {
    const [userId, friendId] = [new Types.ObjectId(), new Types.ObjectId()];
    const pair = getPair(String(userId), String(friendId));
    const fields = { pair, senderId: friendId, recipientId: userId };
    await MessageModel.insertMany(
      Array.from({ length: 200 }, (_, i) => ({ ...fields, text: `${i}`, read: i < 195 })),
    );
    const plan = await MessageModel.aggregate(latestMessages([pair])).explain('executionStats');
    assert.match(JSON.stringify(plan), /DISTINCT_SCAN/);
    const [chat] = await mongoMessageRepository.findConversations(String(userId), [
      String(friendId),
    ]);
    assert.deepEqual([chat?.lastMessage.text, chat?.unread], ['199', 5]);
  });

  testRepositories({
    friendRepository: mongoFriendRepository,
    messageRepository: mongoMessageRepository,
    notificationRepository: mongoNotificationRepository,
    peopleRepository: mongoPeopleRepository,
    userRepository: mongoUserRepository,
    sessionRepository: mongoSessionRepository,
  });
});
