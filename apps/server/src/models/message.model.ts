import { model, Schema, type Types } from 'mongoose';
import { MESSAGE_MAX_LENGTH } from '../types/social.ts';

export interface MessageFields {
  pair: string;
  senderId: Types.ObjectId;
  recipientId: Types.ObjectId;
  text: string;
  read: boolean;
  createdAt: Date;
}

const user = { type: Schema.Types.ObjectId, ref: 'User', required: true } as const;

const messageSchema = new Schema<MessageFields>(
  {
    pair: { type: String, required: true },
    senderId: user,
    recipientId: user,
    text: { type: String, required: true, maxlength: MESSAGE_MAX_LENGTH },
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// One conversation, the latest message first.
messageSchema.index({ pair: 1, _id: -1 });

// Unread messages. Read ones are left out, which keeps this index small.
messageSchema.index({ recipientId: 1, pair: 1 }, { partialFilterExpression: { read: false } });

export const MessageModel = model('Message', messageSchema);
