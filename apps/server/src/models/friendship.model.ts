import { model, Schema, type Types } from 'mongoose';
import type { Friendship } from '../types/social.ts';

export interface FriendshipFields {
  pair: string;
  requesterId: Types.ObjectId;
  recipientId: Types.ObjectId;
  status: Friendship['status'];
  updatedAt: Date;
}

const user = { type: Schema.Types.ObjectId, ref: 'User', required: true } as const;

const friendshipSchema = new Schema<FriendshipFields>(
  {
    // Two people can only have one request or friendship, whoever started it.
    pair: { type: String, required: true, unique: true },
    requesterId: user,
    recipientId: user,
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  },
  { timestamps: true },
);

friendshipSchema.index({ requesterId: 1, status: 1 });
friendshipSchema.index({ recipientId: 1, status: 1 });

export const FriendshipModel = model('Friendship', friendshipSchema);
