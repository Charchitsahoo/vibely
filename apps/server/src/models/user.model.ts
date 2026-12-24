import { model, Schema } from 'mongoose';
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  PRESENCE_STATUSES,
  type User,
  USERNAME_PATTERN,
  VISIBILITIES,
} from '../types/user.ts';

/** GeoJSON, the format MongoDB uses for places. The longitude comes first. */
interface Point {
  type: 'Point';
  coordinates: [longitude: number, latitude: number];
}

export interface UserFields extends Omit<User, 'id' | 'location'> {
  location?: Point;
  locationUpdatedAt?: Date;
}

const pointSchema = new Schema<Point>(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
);

const userSchema = new Schema<UserFields>(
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
    // An approximate spot. It only exists while location sharing is on.
    location: { type: pointSchema },
    locationUpdatedAt: { type: Date },
  },
  { timestamps: true },
);

// People in one part of the map, the latest updates on the map, and the newest people.
userSchema.index({ visibility: 1, location: '2dsphere' });
userSchema.index({ visibility: 1, locationUpdatedAt: -1 });
userSchema.index({ visibility: 1, createdAt: -1 });

export const UserModel = model('User', userSchema);
