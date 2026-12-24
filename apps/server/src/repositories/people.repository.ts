import { isValidObjectId } from 'mongoose';
import { type UserFields, UserModel } from '../models/user.model.ts';
import type { Coordinates, Person } from '../types/user.ts';
import { escapeForRegExp } from '../utils/text.ts';
import { runQuery } from './run-query.ts';
import { toLocation } from './user.repository.ts';

export interface MapArea extends Coordinates {
  radiusKm: number;
}

export interface MapFilter {
  /** Leave out for the whole world. */
  area?: MapArea;
  updatedAfter?: Date;
}

/**
 * Finds other people. Results only contain those the viewer is allowed to see, and only
 * their public details. The viewer is never part of a list.
 */
export interface PeopleRepository {
  findById(viewerId: string, id: string): Promise<Person | null>;
  /** People on the map, the most recently updated first. */
  findOnMap(viewerId: string, filter: MapFilter, limit: number): Promise<Person[]>;
  /** Matches the start of usernames, and of each word in display names. */
  search(viewerId: string, text: string, limit: number): Promise<Person[]>;
  findNewest(viewerId: string, limit: number): Promise<Person[]>;
}

const EARTH_RADIUS_KM = 6378.1;
const PUBLIC_FIELDS = 'username displayName avatar bio locationSharing location locationUpdatedAt';

/**
 * Decides who can be seen. Every query about other people starts here, so nobody can be
 * hidden in one place and still turn up in another. Friends do not exist yet, so people
 * who only want to be seen by friends are invisible to everyone.
 */
function visibleTo(viewerId: string) {
  return { _id: { $ne: viewerId }, visibility: 'public' as const };
}

function toPerson(document: UserFields & { _id: unknown }): Person {
  return {
    id: String(document._id),
    username: document.username,
    displayName: document.displayName,
    avatar: document.avatar,
    bio: document.bio,
    location: document.locationSharing ? toLocation(document) : null,
  };
}

export const mongoPeopleRepository: PeopleRepository = {
  async findById(viewerId, id) {
    if (!isValidObjectId(id)) return null;
    const document = await runQuery(() =>
      UserModel.findOne({ ...visibleTo(viewerId), _id: id }, PUBLIC_FIELDS).lean(),
    );
    return document && toPerson(document);
  },

  async findOnMap(viewerId, { area, updatedAfter }, limit) {
    const place = area
      ? {
          $geoWithin: {
            $centerSphere: [[area.longitude, area.latitude], area.radiusKm / EARTH_RADIUS_KM],
          },
        }
      : { $exists: true };
    const documents = await runQuery(() =>
      UserModel.find(
        {
          ...visibleTo(viewerId),
          locationSharing: true,
          location: place,
          ...(updatedAfter && { locationUpdatedAt: { $gte: updatedAfter } }),
        },
        PUBLIC_FIELDS,
      )
        .sort({ locationUpdatedAt: -1 })
        .limit(limit)
        .lean(),
    );
    return documents.map(toPerson);
  },

  async search(viewerId, text, limit) {
    const start = escapeForRegExp(text);
    const find = (field: 'username' | 'displayName', pattern: object) =>
      runQuery(() =>
        UserModel.find({ ...visibleTo(viewerId), [field]: pattern }, PUBLIC_FIELDS)
          .sort({ [field]: 1 })
          .limit(limit)
          .lean(),
      );
    const [byUsername, byName] = await Promise.all([
      find('username', { $regex: `^${start.toLowerCase()}` }),
      find('displayName', { $regex: `(^|[^\\p{L}\\p{M}\\p{N}])${start}`, $options: 'i' }),
    ]);

    // Someone can match in both ways.
    const people = new Map([...byUsername, ...byName].map(toPerson).map((p) => [p.id, p]));
    return [...people.values()].slice(0, limit);
  },

  async findNewest(viewerId, limit) {
    const documents = await runQuery(() =>
      UserModel.find(visibleTo(viewerId), PUBLIC_FIELDS)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
    );
    return documents.map(toPerson);
  },
};
