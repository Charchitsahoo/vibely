import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { SessionModel } from './session.model.ts';
import { UserModel } from './user.model.ts';

/** Validates a document and returns the names of the fields that were refused. */
async function getInvalidFields(values: object): Promise<string[]> {
  try {
    await new UserModel(values).validate();
    return [];
  } catch (error) {
    assert.ok(error instanceof Error && 'errors' in error);
    return Object.keys(error.errors as object).sort();
  }
}

const validUser = {
  googleId: '1234567890',
  email: 'Maya@Example.com',
  username: 'maya4821',
  displayName: 'Maya',
};

describe('User', () => {
  test('applies private defaults and normalizes the email address', async () => {
    assert.deepEqual(await getInvalidFields(validUser), []);

    const user = new UserModel(validUser);
    assert.equal(user.email, 'maya@example.com');
    assert.equal(user.avatar, '');
    assert.equal(user.bio, '');
    assert.equal(user.status, 'offline');
    assert.equal(user.locationSharing, false);
    assert.equal(user.visibility, 'friends');
    // An empty point instead of nothing would break the geospatial index.
    assert.equal(user.get('location'), undefined);
    assert.equal(user.get('locationUpdatedAt'), undefined);
  });

  test('requires the details that identify an account', async () => {
    assert.deepEqual(await getInvalidFields({}), ['displayName', 'email', 'googleId', 'username']);
  });

  test('rejects values outside the allowed ranges', async () => {
    const invalidFields = await getInvalidFields({
      ...validUser,
      username: 'no spaces allowed',
      displayName: 'x'.repeat(41),
      avatar: 'http://insecure.example/photo.png',
      bio: 'x'.repeat(161),
      status: 'away',
      visibility: 'everyone',
    });
    assert.deepEqual(invalidFields, [
      'avatar',
      'bio',
      'displayName',
      'status',
      'username',
      'visibility',
    ]);
  });

  test('has unique indexes for the Google ID, email and username', () => {
    const unique = UserModel.schema
      .indexes()
      .filter(([, options]) => options.unique)
      .map(([fields]) => Object.keys(fields)[0]);
    assert.deepEqual(unique.sort(), ['email', 'googleId', 'username']);
  });

  test('has a geospatial index for the map', () => {
    const fields = UserModel.schema.indexes().map(([field]) => field);
    assert.ok(fields.some((field) => field.location === '2dsphere'));
  });
});

describe('Session', () => {
  test('is removed by MongoDB as soon as it expires', () => {
    const [, options] = SessionModel.schema.indexes().find(([fields]) => 'expiresAt' in fields)!;
    assert.equal(options.expireAfterSeconds, 0);
  });
});
