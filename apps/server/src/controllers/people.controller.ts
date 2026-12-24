import type { Request, Response } from 'express';
import { getCurrentUser } from '../middleware/require-auth.ts';
import { getQuery } from '../middleware/validate.ts';
import type { PeopleService } from '../services/people.service.ts';
import type { MapQuery, SearchQuery } from '../validation/location.schema.ts';
import { toProfile, toSummary } from './person.ts';

export function createPeopleController(service: PeopleService) {
  return {
    async showMap(_req: Request, res: Response): Promise<void> {
      const query = getQuery<MapQuery>(res);
      const { people, hasMore } = await service.findOnMap(getCurrentUser(res), query);
      res.json({ status: 'ok', data: { people: people.map(toSummary), hasMore } });
    },

    async search(_req: Request, res: Response): Promise<void> {
      const { q } = getQuery<SearchQuery>(res);
      const { people, hasMore } = await service.search(getCurrentUser(res), q);
      res.json({ status: 'ok', data: { people: people.map(toSummary), hasMore } });
    },

    async suggest(_req: Request, res: Response): Promise<void> {
      const people = await service.suggest(getCurrentUser(res));
      res.json({ status: 'ok', data: { people: people.map(toSummary) } });
    },

    async showProfile(req: Request<{ id: string }>, res: Response): Promise<void> {
      const person = await service.getPerson(getCurrentUser(res), req.params.id);
      res.json({ status: 'ok', data: { user: toProfile(person) } });
    },
  };
}
