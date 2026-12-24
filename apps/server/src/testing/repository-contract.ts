import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import type { PeopleRepository } from '../repositories/people.repository.ts';
import { DuplicateError } from '../repositories/run-query.ts';
import type { SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import type { Coordinates, NewUser, Person, User } from '../types/user.ts';

interface Repositories {
  peopleRepository: PeopleRepository;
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

const oslo: Coordinates = { latitude: 59.91, longitude: 10.75 };

/**
 * Behaviour every implementation must share. Running the same tests against memory and
 * MongoDB shows that the in-memory version is a fair stand-in for the real one.
 */
export function testRepositories(repositories: Repositories): void {
  const { peopleRepository, userRepository, sessionRepository } = repositories;

  /** Someone who can be found, and is on the map if a spot is given. */
  async function createPerson(
    spot?: Coordinates,
    { visibility = 'public', ...input }: Partial<NewUser & Pick<User, 'visibility'>> = {},
  ): Promise<User> {
    const { id } = await userRepository.create(createNewUser(input));
    const user = await userRepository.updateSharing(id, { visibility, locationSharing: true });
    return (spot ? await userRepository.saveLocation(id, spot) : user)!;
  }

  test('creates people with private defaults and finds them again', async () => {
    const input = createNewUser();
    const user = await userRepository.create(input);

    assert.match(user.id, /^[0-9a-f]{24}$/);
    assert.equal(user.bio, '');
    assert.equal(user.status, 'offline');
    assert.equal(user.locationSharing, false);
    assert.equal(user.visibility, 'friends');
    assert.equal(user.location, null);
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
    assert.equal(await userRepository.updateSharing(unknownId, { visibility: 'public' }), null);
    assert.equal(await userRepository.saveLocation(unknownId, oslo), null);
    assert.equal(await peopleRepository.findById(unknownId, unknownId), null);
    assert.equal(await peopleRepository.findById(unknownId, 'not-an-id'), null);
  });

  test('changes only the given fields', async () => {
    const user = await userRepository.create(createNewUser());
    const updated = await userRepository.update(user.id, { bio: 'Hello' });

    assert.equal(updated?.bio, 'Hello');
    assert.equal(updated?.displayName, user.displayName);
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

  test('stores a location only while sharing is on, and erases it afterwards', async () => {
    const { id } = await userRepository.create(createNewUser());
    assert.equal(await userRepository.saveLocation(id, oslo), null);
    assert.equal((await userRepository.findById(id))?.location, null);

    await userRepository.updateSharing(id, { locationSharing: true });
    const shared = await userRepository.saveLocation(id, oslo);
    assert.equal(shared?.location?.latitude, oslo.latitude);
    assert.equal(shared?.location?.longitude, oslo.longitude);
    assert.ok(Math.abs(Date.now() - shared!.location!.updatedAt.getTime()) < 60_000);
    assert.deepEqual(await userRepository.findById(id), shared);

    const hidden = await userRepository.updateSharing(id, { visibility: 'hidden' });
    assert.deepEqual(hidden?.location, shared?.location, 'other changes keep the location');

    const stopped = await userRepository.updateSharing(id, { locationSharing: false });
    assert.equal(stopped?.locationSharing, false);
    assert.equal(stopped?.location, null);
    await userRepository.updateSharing(id, { locationSharing: true });
    assert.equal((await userRepository.findById(id))?.location, null, 'it does not come back');
  });

  test('only finds people who chose to be public', async () => {
    const viewer = await createPerson(oslo);
    const name = `Quill${randomBytes(4).toString('hex')}`;
    const spot = { latitude: 48.2, longitude: 16.4 };
    const seen = await createPerson(spot, { displayName: name });
    for (const visibility of ['friends', 'hidden'] as const) {
      const unseen = await createPerson(spot, { displayName: name, visibility });
      assert.equal(await peopleRepository.findById(viewer.id, unseen.id), null);
      assert.equal(await peopleRepository.findById(unseen.id, unseen.id), null);
    }

    const { id, username, displayName, avatar, bio, location } = seen;
    const expected: Person = { id, username, displayName, avatar, bio, location };
    const area = { ...spot, radiusKm: 1 };
    assert.deepEqual(await peopleRepository.findById(viewer.id, seen.id), expected);
    assert.deepEqual(await peopleRepository.findOnMap(viewer.id, { area }, 10), [expected]);
    assert.deepEqual(await peopleRepository.search(viewer.id, name, 10), [expected]);
    assert.deepEqual(await peopleRepository.findNewest(viewer.id, 1), [expected]);
  });

  test('never lists the viewer', async () => {
    const viewer = await createPerson({ latitude: -33.9, longitude: 18.4 });

    const lists = await Promise.all([
      peopleRepository.findOnMap(viewer.id, {}, 100),
      peopleRepository.search(viewer.id, viewer.username, 100),
      peopleRepository.findNewest(viewer.id, 100),
    ]);
    assert.ok(lists.flat().every((person) => person.id !== viewer.id));
  });

  test('leaves people without a location off the map', async () => {
    const viewer = await createPerson();
    const waiting = await createPerson();
    const stopped = await createPerson(oslo);
    await userRepository.updateSharing(stopped.id, { locationSharing: false });

    const people = await peopleRepository.findOnMap(viewer.id, {}, 100);
    assert.ok(people.every((person) => person.location !== null));
    assert.ok(people.every(({ id }) => id !== waiting.id && id !== stopped.id));
    assert.equal((await peopleRepository.findById(viewer.id, stopped.id))?.location, null);
  });

  test('finds people in one part of the map, also across the date line', async () => {
    const viewer = await createPerson();
    const west = await createPerson({ latitude: -16.8, longitude: 179.9 });
    const east = await createPerson({ latitude: -16.8, longitude: -179.9 });
    const far = await createPerson({ latitude: -16.8, longitude: 178.4 });
    const findAround = async (longitude: number, radiusKm: number) => {
      const area = { latitude: -16.8, longitude, radiusKm };
      const people = await peopleRepository.findOnMap(viewer.id, { area }, 10);
      return people.map((person) => person.id).sort();
    };

    assert.deepEqual(await findAround(180, 15), [west.id, east.id].sort());
    assert.deepEqual(await findAround(179.9, 5), [west.id]);
    assert.deepEqual(await findAround(179.9, 200), [west.id, east.id, far.id].sort());
    assert.ok((await findAround(0, 20_000)).length > 3, 'covers the whole world');
  });

  test('lists the latest updates first, up to the limit', async () => {
    const viewer = await createPerson();
    const place = { latitude: 64.1, longitude: -21.9 };
    const first = await createPerson(place);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await createPerson(place);
    const area = { ...place, radiusKm: 1 };
    const find = async (updatedAfter: Date | undefined, limit: number) => {
      const filter = { area, ...(updatedAfter && { updatedAfter }) };
      const people = await peopleRepository.findOnMap(viewer.id, filter, limit);
      return people.map((person) => person.id);
    };

    assert.deepEqual(await find(undefined, 10), [second.id, first.id]);
    assert.deepEqual(await find(undefined, 1), [second.id]);
    assert.deepEqual(await find(second.location!.updatedAt, 10), [second.id]);
    assert.deepEqual(await find(new Date(Date.now() + 60_000), 10), []);
  });

  test('searches usernames and every word of display names', async () => {
    const viewer = await createPerson();
    const tag = randomBytes(4).toString('hex');
    const elodie = await createPerson(undefined, {
      username: `zoe_${tag}`,
      displayName: `Élodie O'Quinn-${tag} (she.*)`,
    });
    const find = async (text: string) => {
      const people = await peopleRepository.search(viewer.id, text, 50);
      return people.some((person) => person.id === elodie.id);
    };

    for (const text of [`ZOE_${tag}`, 'élodie o', 'ÉLODIE', `quinn-${tag}`, tag, '(she.*)']) {
      assert.equal(await find(text), true, text);
    }
    for (const text of [`oe_${tag}`, 'lodie', '.*', '^', '[', '\\']) {
      assert.equal(await find(text), false, text);
    }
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
