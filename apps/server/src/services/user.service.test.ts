import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createMemoryRepositories } from '../testing/memory-repositories.ts';
import { maya } from '../testing/test-app.ts';
import { USERNAME_PATTERN } from '../types/user.ts';
import { createUserChanges } from './user-changes.ts';
import { createUserService, suggestUsername, type UserService } from './user.service.ts';

let memory: ReturnType<typeof createMemoryRepositories>;
let service: UserService;

beforeEach(() => {
  memory = createMemoryRepositories();
  service = createUserService(memory.userRepository, createUserChanges(memory.userRepository));
});

test('suggested usernames are valid for any name', () => {
  const names = ['Maya Rao', 'Zoë', '李雷', '', '  ', '42nd Street', 'A', 'x'.repeat(80), "O'Neil"];
  for (const name of names) {
    assert.match(suggestUsername(name), USERNAME_PATTERN, `for "${name}"`);
  }
  assert.match(suggestUsername('Zoë Lind'), /^zoe\d{4}$/);
  assert.match(suggestUsername('李雷'), /^viber\d{4}$/);
});

test('two simultaneous first visits create one account', async () => {
  const [first, second] = await Promise.all([
    service.signInWithGoogle(maya),
    service.signInWithGoogle(maya),
  ]);

  assert.equal(first.id, second.id);
  assert.equal(memory.users.size, 1);
});

test('tries another username when the suggestion is taken', async () => {
  const { create } = memory.userRepository;
  const tried: string[] = [];
  memory.userRepository.create = async (user) => {
    tried.push(user.username);
    // Pretend the first suggestion already belongs to somebody else.
    if (tried.length === 1) {
      await create({ ...user, googleId: 'other', email: 'other@example.com' });
    }
    return create(user);
  };

  const user = await service.signInWithGoogle(maya);
  assert.equal(tried.length, 2);
  assert.equal(user.username, tried[1]);
});

test('returning visitors get their new photo and address but keep their own edits', async () => {
  const account = await service.signInWithGoogle(maya);
  await service.updateProfile(account.id, { displayName: 'Captain Maya' });

  const user = await service.signInWithGoogle({
    ...maya,
    email: 'maya.rao@example.com',
    name: 'M. Rao',
    picture: 'https://images.example/new.png',
  });
  assert.equal(user.id, account.id);
  assert.equal(user.email, 'maya.rao@example.com');
  assert.equal(user.avatar, 'https://images.example/new.png');
  assert.equal(user.displayName, 'Captain Maya');
});

test('an address that another account uses is not copied', async () => {
  const account = await service.signInWithGoogle(maya);
  await service.signInWithGoogle({ ...maya, googleId: 'leo', email: 'leo@example.com' });

  const user = await service.signInWithGoogle({
    ...maya,
    email: 'leo@example.com',
    picture: 'https://images.example/new.png',
  });
  assert.equal(user.id, account.id);
  assert.equal(user.email, maya.email);
  assert.equal(user.avatar, 'https://images.example/new.png');
});

test('names from Google are tidied up before they are saved', async () => {
  const names = [
    ['  Maya \n  Rao ', 'Maya Rao'],
    ['Maya\u202E Rao\u0007', 'Maya Rao'],
    ['x'.repeat(80), 'x'.repeat(40)],
    ['', 'New viber'],
    ['\u200B\u200D', 'New viber'],
  ] as const;

  for (const [index, [name, expected]] of names.entries()) {
    const profile = { ...maya, googleId: `id-${index}`, email: `${index}@example.com`, name };
    assert.equal((await service.signInWithGoogle(profile)).displayName, expected);
  }
});
