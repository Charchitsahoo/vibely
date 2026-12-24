import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { DuplicateError } from '../repositories/run-query.ts';
import type { SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import type { NewUser } from '../types/user.ts';

interface Repositories {
  userRepository: UserRepository;
  sessionRepository: SessionRepository;
}

function createNewUser(changes: Partial<NewUser> = {}): NewUser {
  const id = randomBytes(6).toString('hex');
  return {
    googleId: `google-${id}`,
    email: `${id}@example.com`,
    username: `user_${id}`,
    displayName: 'Test Person',
    avatar: '',
    ...changes,
  };
}

/**
 * Behaviour every implementation must share. Running the same tests against memory and
 * MongoDB shows that the in-memory version is a fair stand-in for the real one.
 */
export function testRepositories({ userRepository, sessionRepository }: Repositories): void {
  test('creates people with private defaults and finds them again', async () => {
    const input = createNewUser();
    const user = await userRepository.create(input);

    assert.match(user.id, /^[0-9a-f]{24}$/);
    assert.equal(user.bio, '');
    assert.equal(user.status, 'offline');
    assert.equal(user.locationSharing, false);
    assert.equal(user.visibility, 'friends');
    assert.ok(user.createdAt instanceof Date);
    assert.ok(user.updatedAt instanceof Date);
    assert.deepEqual(await userRepository.findById(user.id), user);
    assert.deepEqual(await userRepository.findByGoogleId(input.googleId), user);
  });

  test('returns null for people who do not exist', async () => {
    const unknownId = randomBytes(12).toString('hex');

    assert.equal(await userRepository.findById(unknownId), null);
    assert.equal(await userRepository.findById('not-an-id'), null);
    assert.equal(await userRepository.findByGoogleId('nobody'), null);
    assert.equal(await userRepository.update(unknownId, { bio: 'x' }), null);
  });

  test('changes only the given fields', async () => {
    const user = await userRepository.create(createNewUser());
    const updated = await userRepository.update(user.id, { bio: 'Hello', visibility: 'hidden' });

    assert.equal(updated?.bio, 'Hello');
    assert.equal(updated?.visibility, 'hidden');
    assert.equal(updated?.email, user.email);
    assert.equal(updated?.googleId, user.googleId);
    assert.ok(updated!.updatedAt >= user.updatedAt);
    assert.deepEqual(await userRepository.findById(user.id), updated);
  });

  for (const field of ['googleId', 'email', 'username'] as const) {
    test(`does not allow two people with the same ${field}`, async () => {
      const first = await userRepository.create(createNewUser());

      await assert.rejects(
        userRepository.create(createNewUser({ [field]: first[field] })),
        (error) => error instanceof DuplicateError && error.field === field,
      );
    });
  }

  test('does not allow changing a username to one that is taken', async () => {
    const first = await userRepository.create(createNewUser());
    const second = await userRepository.create(createNewUser());

    await assert.rejects(
      userRepository.update(second.id, { username: first.username }),
      (error) => error instanceof DuplicateError && error.field === 'username',
    );
    assert.equal((await userRepository.findById(second.id))?.username, second.username);
  });

  test('stores, finds and deletes sessions', async () => {
    const session = {
      id: randomBytes(32).toString('hex'),
      userId: randomBytes(12).toString('hex'),
      expiresAt: new Date(Date.now() + 60_000),
    };
    await sessionRepository.create(session);

    assert.deepEqual(await sessionRepository.findById(session.id), session);
    await sessionRepository.delete(session.id);
    assert.equal(await sessionRepository.findById(session.id), null);
    await sessionRepository.delete(session.id);
  });
}
