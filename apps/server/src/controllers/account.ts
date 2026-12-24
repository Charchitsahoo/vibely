import type { User } from '../types/user.ts';

/**
 * What people see about their own account. It includes the email address, so never send
 * it to anyone else. The Google ID stays on the server.
 */
export function toAccount(user: User) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    locationSharing: user.locationSharing,
    visibility: user.visibility,
    location: user.location,
    createdAt: user.createdAt,
  };
}
