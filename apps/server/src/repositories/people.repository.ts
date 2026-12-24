import { isValidObjectId } from 'mongoose';
import { type UserFields, UserModel } from '../models/user.model.ts';
import type { Viewer } from '../types/social.ts';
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
  findById(viewer: Viewer, id: string): Promise<Person | null>;
  /**
   * Friends and people with an open request, also when they are hidden. The location is
   * only included if the viewer may see it.
   */
  findByIds(viewer: Viewer, ids: readonly string[]): Promise<Person[]>;
  /** People who contacted someone, without their location. */
  findContacts(ids: readonly string[]): Promise<Person[]>;
  /** People on the map, the most recently updated first. */
  findOnMap(viewer: Viewer, filter: MapFilter, limit: number): Promise<Person[]>;
  /** Matches the start of usernames, and of each word in display names. */
  search(viewer: Viewer, text: string, limit: number): Promise<Person[]>;
  findNewest(viewer: Viewer, limit: number): Promise<Person[]>;
}

const EARTH_RADIUS_KM = 6378.1;
const PUBLIC_FIELDS = 'username displayName avatar bio locationSharing location locationUpdatedAt';

/**
 * Decides who can be seen. Every query about other people starts here, so nobody can be
 * hidden in one place and still turn up in another. The rule matches canSee.
 */
function visibleTo({ id, friendIds }: Viewer) {
  return {
    _id: { $ne: id },
    $or: [
      { visibility: 'public' as const },
      { visibility: 'friends' as const, _id: { $in: [...friendIds] } },
    ],
  };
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
  async findById(viewer, id) {
    if (!isValidObjectId(id)) return null;
    const document = await runQuery(() =>
      UserModel.findOne({ $and: [{ _id: id }, visibleTo(viewer)] }, PUBLIC_FIELDS).lean(),
    );
    return document && toPerson(document);
  },

  async findByIds(viewer, ids) {
    const [everyone, visible] = await Promise.all([
      this.findContacts(ids),
      runQuery(() =>
        UserModel.find({ $and: [{ _id: { $in: ids } }, visibleTo(viewer)] }, PUBLIC_FIELDS).lean(),
      ),
    ]);
    const people = new Map([...everyone, ...visible.map(toPerson)].map((p) => [p.id, p]));
    return [...people.values()];
  },

  async findContacts(ids) {
    const documents = await runQuery(() =>
      UserModel.find({ _id: { $in: ids } }, PUBLIC_FIELDS).lean(),
    );
    return documents.map((document) => ({ ...toPerson(document), location: null }));
  },

  async findOnMap(viewer, { area, updatedAfter }, limit) {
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
          ...visibleTo(viewer),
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

  async search(viewer, text, limit) {
    const start = escapeForRegExp(text);
    const find = (field: 'username' | 'displayName', pattern: object) =>
      runQuery(() =>
        UserModel.find({ ...visibleTo(viewer), [field]: pattern }, PUBLIC_FIELDS)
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

  async findNewest(viewer, limit) {
    const documents = await runQuery(() =>
      UserModel.find(visibleTo(viewer), PUBLIC_FIELDS).sort({ createdAt: -1 }).limit(limit).lean(),
    );
    return documents.map(toPerson);
  },
};
