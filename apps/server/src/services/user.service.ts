import { randomInt } from 'node:crypto';
import { DuplicateError } from '../repositories/run-query.ts';
import type {
  UserChanges as AccountChanges,
  UserRepository,
} from '../repositories/user.repository.ts';
import { DISPLAY_NAME_MAX_LENGTH, type ProfileChanges, type User } from '../types/user.ts';
import { HttpError } from '../utils/http-error.ts';
import { hasVisibleText, toSingleLine } from '../utils/text.ts';
import type { GoogleProfile } from './google.service.ts';
import { SignInError } from './sign-in-error.ts';
import type { UserChanges } from './user-changes.ts';

const USERNAME_ATTEMPTS = 6;

/**
 * Suggests a username from someone's first name, such as "maya4821". It is never based
 * on the email address, because usernames are visible to other people.
 */
export function suggestUsername(name: string): string {
  const [firstName = ''] = name.trim().split(/\s+/);
  const letters = firstName
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^\d+/, '')
    .slice(0, 14);
  return `${letters || 'viber'}${randomInt(1000, 10_000)}`;
}

function suggestDisplayName(name: string): string {
  const displayName = toSingleLine(name).slice(0, DISPLAY_NAME_MAX_LENGTH).trim();
  return hasVisibleText(displayName) ? displayName : 'New viber';
}

export type UserService = ReturnType<typeof createUserService>;

export function createUserService(users: UserRepository, accountChanges: UserChanges) {
  async function createAccount(profile: GoogleProfile): Promise<User> {
    for (let attempt = 0; attempt < USERNAME_ATTEMPTS; attempt += 1) {
      try {
        return await users.create({
          googleId: profile.googleId,
          email: profile.email,
          username: suggestUsername(profile.name),
          displayName: suggestDisplayName(profile.name),
          avatar: profile.picture,
        });
      } catch (error) {
        if (!(error instanceof DuplicateError)) throw error;
        // Two sign-ins at the same moment can race to create one account. Use the winner.
        const existing = await users.findByGoogleId(profile.googleId);
        if (existing) return existing;
        // The address belongs to a different Google account. Linking the two would hand
        // the existing account to someone else if the address was ever reassigned.
        if (error.field === 'email') {
          throw new SignInError('email-in-use', 'Another account already uses this email address');
        }
      }
    }
    throw new Error('No free username found');
  }

  /** Copies changes made at Google. Details edited in Vibely are left alone. */
  async function refreshAccount(user: User, profile: GoogleProfile): Promise<User> {
    const changes: AccountChanges = {};
    if (profile.picture !== user.avatar) changes.avatar = profile.picture;
    if (profile.email !== user.email) changes.email = profile.email;
    if (Object.keys(changes).length === 0) return user;

    try {
      return (await users.update(user.id, changes)) ?? user;
    } catch (error) {
      if (!(error instanceof DuplicateError)) throw error;
      // Another account uses the new address. Signing in still works with the old one.
      return (await users.update(user.id, { avatar: profile.picture })) ?? user;
    }
  }

  return {
    /** Finds the account for a Google profile, or creates it on the first visit. */
    async signInWithGoogle(profile: GoogleProfile): Promise<User> {
      const user = await users.findByGoogleId(profile.googleId);
      return user ? refreshAccount(user, profile) : createAccount(profile);
    },

    async updateProfile(userId: string, changes: ProfileChanges): Promise<User> {
      try {
        return await accountChanges.apply(userId, async () => {
          const user = await users.update(userId, changes);
          if (!user) throw new HttpError(404, 'This account no longer exists');
          return user;
        });
      } catch (error) {
        if (error instanceof DuplicateError && error.field === 'username') {
          throw new HttpError(409, 'That username is taken', {
            username: 'That username is taken. Try another one.',
          });
        }
        throw error;
      }
    },
  };
}
