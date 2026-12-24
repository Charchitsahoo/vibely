import { type NotificationFields, NotificationModel } from '../models/notification.model.ts';
import type { Notification, NotificationInput, NotificationKind } from '../types/social.ts';
import { runQuery } from './run-query.ts';

export interface NotificationFilter {
  id?: string;
  actorId?: string;
  kind?: NotificationKind;
}

export interface NotificationRepository {
  /** Something that happens again before it was read is counted instead of repeated. */
  add(input: NotificationInput): Promise<Notification>;
  /** The latest first. */
  find(userId: string, limit: number): Promise<Notification[]>;
  countUnread(userId: string): Promise<number>;
  /** Marks all unread notifications that match. Returns whether there were any. */
  markRead(userId: string, filter?: NotificationFilter): Promise<boolean>;
}

function toNotification(document: NotificationFields & { _id: unknown }): Notification {
  return {
    id: String(document._id),
    userId: document.userId.toString(),
    actorId: document.actorId.toString(),
    kind: document.kind,
    item: document.item,
    count: document.count,
    read: document.read,
    createdAt: document.createdAt,
  };
}

export const mongoNotificationRepository: NotificationRepository = {
  async add(input) {
    const document = await runQuery(() =>
      NotificationModel.findOneAndUpdate(
        { ...input, read: false },
        { $set: { createdAt: new Date() }, $inc: { count: 1 } },
        // The increment sets the count to one for a new notification.
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: false, lean: true },
      ),
    );
    if (!document) throw new Error('The notification was not saved');
    return toNotification(document);
  },

  async find(userId, limit) {
    const documents = await runQuery(() =>
      NotificationModel.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean(),
    );
    return documents.map(toNotification);
  },

  countUnread: (userId) =>
    runQuery(() => NotificationModel.countDocuments({ userId, read: false })),

  async markRead(userId, { id, ...filter } = {}) {
    const { modifiedCount } = await runQuery(() =>
      NotificationModel.updateMany(
        { userId, read: false, ...filter, ...(id && { _id: id }) },
        { $set: { read: true } },
      ),
    );
    return modifiedCount > 0;
  },
};
