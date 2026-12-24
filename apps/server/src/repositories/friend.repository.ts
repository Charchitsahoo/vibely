import { type FriendshipFields, FriendshipModel } from '../models/friendship.model.ts';
import { type Friendship, getPair } from '../types/social.ts';
import { runQuery } from './run-query.ts';

export interface FriendRepository {
  /** Whatever is between two people, in either direction. */
  find(a: string, b: string): Promise<Friendship | null>;
  /** Friends and open requests, the latest first. Declined requests are left out. */
  findAll(userId: string): Promise<Friendship[]>;
  findFriendIds(userId: string): Promise<string[]>;
  /** Rejects with a DuplicateError if there already is something between them. */
  request(requesterId: string, recipientId: string): Promise<void>;
  /** Answers an open request. Returns whether there was one. */
  answer(
    recipientId: string,
    requesterId: string,
    status: 'accepted' | 'declined',
  ): Promise<boolean>;
  /** Deletes it if it still has the given status. Returns whether it did. */
  delete(a: string, b: string, status: Friendship['status']): Promise<boolean>;
}

function toFriendship(document: FriendshipFields): Friendship {
  return {
    requesterId: document.requesterId.toString(),
    recipientId: document.recipientId.toString(),
    status: document.status,
    updatedAt: document.updatedAt,
  };
}

const involving = (userId: string) => ({
  $or: [{ requesterId: userId }, { recipientId: userId }],
});

export const mongoFriendRepository: FriendRepository = {
  async find(a, b) {
    const document = await runQuery(() => FriendshipModel.findOne({ pair: getPair(a, b) }).lean());
    return document && toFriendship(document);
  },

  async findAll(userId) {
    const documents = await runQuery(() =>
      FriendshipModel.find({ ...involving(userId), status: { $in: ['pending', 'accepted'] } })
        .sort({ updatedAt: -1 })
        .lean(),
    );
    return documents.map(toFriendship);
  },

  async findFriendIds(userId) {
    const documents = await runQuery(() =>
      FriendshipModel.find({ ...involving(userId), status: 'accepted' }).lean(),
    );
    return documents
      .map(toFriendship)
      .map(({ requesterId, recipientId }) => (requesterId === userId ? recipientId : requesterId));
  },

  async request(requesterId, recipientId) {
    const pair = getPair(requesterId, recipientId);
    await runQuery(() => FriendshipModel.create({ pair, requesterId, recipientId }));
  },

  async answer(recipientId, requesterId, status) {
    const pair = getPair(recipientId, requesterId);
    const { modifiedCount } = await runQuery(() =>
      FriendshipModel.updateOne({ pair, recipientId, status: 'pending' }, { $set: { status } }),
    );
    return modifiedCount > 0;
  },

  async delete(a, b, status) {
    const { deletedCount } = await runQuery(() =>
      FriendshipModel.deleteOne({ pair: getPair(a, b), status }),
    );
    return deletedCount > 0;
  },
};
