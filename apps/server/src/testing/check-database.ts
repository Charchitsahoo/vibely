/**
 * Runs the repository tests against the MongoDB deployment in .env:
 *
 *   npm run test:database --workspace apps/server
 *
 * Everything happens in a separate database, which is emptied afterwards.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import mongoose from 'mongoose';
import { disconnectDatabase, isDatabaseReady, openDatabase } from '../config/database.ts';
import { loadEnv } from '../config/env.ts';
import { SessionModel } from '../models/session.model.ts';
import { UserModel } from '../models/user.model.ts';
import { mongoPeopleRepository } from '../repositories/people.repository.ts';
import { mongoSessionRepository } from '../repositories/session.repository.ts';
import { mongoUserRepository } from '../repositories/user.repository.ts';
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
      await UserModel.collection.drop();
      await SessionModel.collection.drop();
    }
    await disconnectDatabase();
  });

  test('is ready, with all indexes in place', async () => {
    assert.equal(isDatabaseReady(), true);

    const userIndexes = await UserModel.listIndexes();
    const unique = userIndexes.filter((index) => index.unique).map((index) => index.name);
    assert.deepEqual(unique.sort(), ['email_1', 'googleId_1', 'username_1']);
    assert.ok(userIndexes.some((index) => index.key.location === '2dsphere'));

    const sessionIndexes = await SessionModel.listIndexes();
    assert.ok(sessionIndexes.some((index) => index.expireAfterSeconds === 0));
  });

  testRepositories({
    peopleRepository: mongoPeopleRepository,
    userRepository: mongoUserRepository,
    sessionRepository: mongoSessionRepository,
  });
});
