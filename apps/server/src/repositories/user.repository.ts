import { isValidObjectId, type UpdateQuery } from 'mongoose';
import { type UserFields, UserModel } from '../models/user.model.ts';
import type {
  ApproximateLocation,
  Coordinates,
  NewUser,
  ProfileChanges,
  SharingChanges,
  User,
} from '../types/user.ts';
import { runQuery } from './run-query.ts';

export type UserChanges = ProfileChanges & Partial<Pick<User, 'email' | 'avatar'>>;

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByGoogleId(googleId: string): Promise<User | null>;
  /** Rejects with a DuplicateError if the Google ID, email or username is taken. */
  create(user: NewUser): Promise<User>;
  /** Rejects with a DuplicateError if the email or username is taken. */
  update(id: string, changes: UserChanges): Promise<User | null>;
  /** Turning location sharing off also deletes the stored location. */
  updateSharing(id: string, changes: SharingChanges): Promise<User | null>;
  /** Stores a location while sharing is on. Returns null when it is off. */
  saveLocation(id: string, spot: Coordinates): Promise<User | null>;
}

type UserDocument = InstanceType<typeof UserModel>;

export function toLocation({
  location,
  locationUpdatedAt,
}: Pick<UserFields, 'location' | 'locationUpdatedAt'>): ApproximateLocation | null {
  if (!location || !locationUpdatedAt) return null;
  const [longitude, latitude] = location.coordinates;
  return { latitude, longitude, updatedAt: locationUpdatedAt };
}

function toUser(document: UserDocument): User {
  return {
    id: document._id.toString(),
    googleId: document.googleId,
    email: document.email,
    username: document.username,
    displayName: document.displayName,
    avatar: document.avatar,
    bio: document.bio,
    status: document.status,
    locationSharing: document.locationSharing,
    visibility: document.visibility,
    location: toLocation(document),
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

async function change(
  id: string,
  update: UpdateQuery<UserFields>,
  condition: { locationSharing?: boolean } = {},
): Promise<User | null> {
  const options = { returnDocument: 'after', runValidators: true } as const;
  const document = await runQuery(() =>
    UserModel.findOneAndUpdate({ _id: id, ...condition }, update, options),
  );
  return document && toUser(document);
}

export const mongoUserRepository: UserRepository = {
  async findById(id) {
    if (!isValidObjectId(id)) return null;
    const document = await runQuery(() => UserModel.findById(id));
    return document && toUser(document);
  },

  async findByGoogleId(googleId) {
    const document = await runQuery(() => UserModel.findOne({ googleId }));
    return document && toUser(document);
  },

  async create(user) {
    return toUser(await runQuery(() => UserModel.create(user)));
  },

  update: (id, changes) => change(id, { $set: changes }),

  updateSharing: (id, changes) =>
    change(id, {
      $set: changes,
      ...(changes.locationSharing === false && { $unset: { location: 1, locationUpdatedAt: 1 } }),
    }),

  saveLocation: (id, { latitude, longitude }) =>
    change(
      id,
      {
        $set: {
          location: { type: 'Point', coordinates: [longitude, latitude] },
          locationUpdatedAt: new Date(),
        },
      },
      // Part of the query, so a late request cannot store a location after sharing has
      // been turned off.
      { locationSharing: true },
    ),
};
