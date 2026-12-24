import type { PeopleRepository } from '../repositories/people.repository.ts';
import type { Person, User } from '../types/user.ts';
import { HttpError } from '../utils/http-error.ts';
import type { MapQuery } from '../validation/location.schema.ts';

const MAP_LIMIT = 200;
const SEARCH_LIMIT = 20;
const SUGGESTION_LIMIT = 6;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface PeopleList {
  people: Person[];
  /** Whether there are more people than the list can hold. */
  hasMore: boolean;
}

export type PeopleService = ReturnType<typeof createPeopleService>;

/** Finds other people. The repository leaves out everyone the viewer may not see. */
export function createPeopleService(people: PeopleRepository) {
  /** Asks for one person too many, which shows whether the list is complete. */
  async function findUpTo(
    limit: number,
    find: (limit: number) => Promise<Person[]>,
  ): Promise<PeopleList> {
    const found = await find(limit + 1);
    return { people: found.slice(0, limit), hasMore: found.length > limit };
  }

  return {
    findOnMap(viewer: User, { area, updatedWithin }: MapQuery): Promise<PeopleList> {
      const updatedAfter = updatedWithin && new Date(Date.now() - updatedWithin * DAY_MS);
      const filter = { ...(area && { area }), ...(updatedAfter && { updatedAfter }) };
      return findUpTo(MAP_LIMIT, (limit) => people.findOnMap(viewer.id, filter, limit));
    },

    search(viewer: User, text: string): Promise<PeopleList> {
      return findUpTo(SEARCH_LIMIT, (limit) => people.search(viewer.id, text, limit));
    },

    suggest: (viewer: User): Promise<Person[]> => people.findNewest(viewer.id, SUGGESTION_LIMIT),

    /** The answer is the same for hidden people as for IDs that do not exist. */
    async getPerson(viewer: User, id: string): Promise<Person> {
      const person = await people.findById(viewer.id, id);
      if (!person) throw new HttpError(404, "This person can't be found");
      return person;
    },
  };
}
