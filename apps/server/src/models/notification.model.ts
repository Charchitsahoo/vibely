import { model, Schema, type Types } from 'mongoose';
import { NOTIFICATION_KINDS, type NotificationKind } from '../types/social.ts';

const LIFETIME_SECONDS = 90 * 24 * 60 * 60;

export interface NotificationFields {
  userId: Types.ObjectId;
  actorId: Types.ObjectId;
  kind: NotificationKind;
  item: string | null;
  count: number;
  read: boolean;
  createdAt: Date;
}

const user = { type: Schema.Types.ObjectId, ref: 'User', required: true } as const;

const notificationSchema = new Schema<NotificationFields>({
  userId: user,
  actorId: user,
  kind: { type: String, enum: NOTIFICATION_KINDS, required: true },
  item: { type: String, default: null },
  count: { type: Number, default: 1 },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, required: true },
});

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, read: 1 });
// Old notifications disappear by themselves, which keeps the free database small.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: LIFETIME_SECONDS });

export const NotificationModel = model('Notification', notificationSchema);
