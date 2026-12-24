import { isValidObjectId } from 'mongoose';
import { UserModel } from '../models/user.model.ts';
import type { NewUser, ProfileChanges, User } from '../types/user.ts';
import { runQuery } from './run-query.ts';

export type UserChanges = ProfileChanges & Partial<Pick<User, 'email' | 'avatar'>>;

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByGoogleId(googleId: string): Promise<User | null>;
  /** Rejects with a DuplicateError if the Google ID, email or username is taken. */
  create(user: NewUser): Promise<User>;
  /** Rejects with a DuplicateError if the email or username is taken. */
  update(id: string, changes: UserChanges): Promise<User | null>;
}

type UserDocument = InstanceType<typeof UserModel>;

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
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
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

  async update(id, changes) {
    const options = { returnDocument: 'after', runValidators: true } as const;
    const document = await runQuery(() =>
      UserModel.findByIdAndUpdate(id, { $set: changes }, options),
    );
    return document && toUser(document);
  },
};
