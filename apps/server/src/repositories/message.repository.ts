import { type PipelineStage, Types } from 'mongoose';
import { type MessageFields, MessageModel } from '../models/message.model.ts';
import { type Conversation, getPair, type Message } from '../types/social.ts';
import { runQuery } from './run-query.ts';

export interface MessageRepository {
  create(senderId: string, recipientId: string, text: string): Promise<Message>;
  /** The latest messages first, optionally only those before a certain one. */
  find(a: string, b: string, limit: number, before?: string): Promise<Message[]>;
  /** The state of the conversations with these people. Those without messages are left out. */
  findConversations(userId: string, otherIds: readonly string[]): Promise<Conversation[]>;
  /** Marks everything the other person has sent as read. Returns whether that changed anything. */
  markRead(userId: string, otherId: string): Promise<boolean>;
}

type MessageDocument = MessageFields & { _id: unknown };

function toMessage(document: MessageDocument): Message {
  return {
    id: String(document._id),
    senderId: document.senderId.toString(),
    recipientId: document.recipientId.toString(),
    text: document.text,
    sentAt: document.createdAt,
  };
}

/** Written so that MongoDB jumps from one conversation to the next in the index. */
export function latestMessages(pairs: readonly string[]): PipelineStage[] {
  return [
    { $match: { pair: { $in: [...pairs] } } },
    { $sort: { pair: 1, _id: -1 } },
    { $group: { _id: '$pair', last: { $first: '$$ROOT' } } },
  ];
}

export const mongoMessageRepository: MessageRepository = {
  async create(senderId, recipientId, text) {
    const pair = getPair(senderId, recipientId);
    return toMessage(
      await runQuery(() => MessageModel.create({ pair, senderId, recipientId, text })),
    );
  },

  async find(a, b, limit, before) {
    const documents = await runQuery(() =>
      MessageModel.find({ pair: getPair(a, b), ...(before && { _id: { $lt: before } }) })
        .sort({ _id: -1 })
        .limit(limit)
        .lean(),
    );
    return documents.map(toMessage);
  },

  async findConversations(userId, otherIds) {
    const pairs = otherIds.map((id) => getPair(userId, id));
    // Two queries that each only touch their index. A single one would read every message.
    const [latest, counts] = await Promise.all([
      runQuery(() => MessageModel.aggregate<{ last: MessageDocument }>(latestMessages(pairs))),
      runQuery(() =>
        MessageModel.aggregate<{ _id: string; unread: number }>([
          {
            $match: {
              recipientId: new Types.ObjectId(userId),
              pair: { $in: pairs },
              read: false,
            },
          },
          { $group: { _id: '$pair', unread: { $sum: 1 } } },
        ]),
      ),
    ]);
    const unreadByPair = new Map(counts.map(({ _id, unread }) => [_id, unread]));
    return latest.map(({ last }) => {
      const unread = unreadByPair.get(last.pair) ?? 0;
      const lastMessage = toMessage(last);
      const { senderId, recipientId } = lastMessage;
      return { userId: senderId === userId ? recipientId : senderId, lastMessage, unread };
    });
  },

  async markRead(userId, otherId) {
    const { modifiedCount } = await runQuery(() =>
      MessageModel.updateMany(
        { pair: getPair(userId, otherId), recipientId: userId, read: false },
        { $set: { read: true } },
      ),
    );
    return modifiedCount > 0;
  },
};
