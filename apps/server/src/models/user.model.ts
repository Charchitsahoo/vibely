import { model, Schema } from 'mongoose';
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  PRESENCE_STATUSES,
  type User,
  USERNAME_PATTERN,
  VISIBILITIES,
} from '../types/user.ts';

const userSchema = new Schema<Omit<User, 'id'>>(
  {
    googleId: { type: String, required: true, unique: true, immutable: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: USERNAME_PATTERN,
    },
    displayName: { type: String, required: true, trim: true, maxlength: DISPLAY_NAME_MAX_LENGTH },
    avatar: { type: String, default: '', match: /^(https:\/\/\S+)?$/ },
    bio: { type: String, default: '', trim: true, maxlength: BIO_MAX_LENGTH },
    status: { type: String, enum: PRESENCE_STATUSES, default: 'offline' },
    // Location stays private until someone decides otherwise.
    locationSharing: { type: Boolean, default: false },
    visibility: { type: String, enum: VISIBILITIES, default: 'friends' },
  },
  { timestamps: true },
);

export const UserModel = model('User', userSchema);
