import type { Coordinates, Person, PersonOnMap, Profile } from '../types/person';
import { callApi } from './api';

export interface MapArea extends Coordinates {
  radiusKm: number;
}

export interface MapQuery {
  area: MapArea | null;
  /** Days since the last update, or null for any time. */
  updatedWithin: number | null;
}

export interface MapPeople {
  people: PersonOnMap[];
  /** Whether the API left people out because there are too many. */
  hasMore: boolean;
}

export function fetchMapPeople({ area, updatedWithin }: MapQuery, signal: AbortSignal) {
  const query = new URLSearchParams();
  if (area) {
    query.set('latitude', area.latitude.toFixed(4));
    query.set('longitude', area.longitude.toFixed(4));
    query.set('radius', area.radiusKm.toFixed(1));
  }
  if (updatedWithin) query.set('updatedWithin', String(updatedWithin));
  return callApi<MapPeople>(`/users/map?${query}`, { signal });
}

export function searchPeople(text: string, signal: AbortSignal) {
  const query = new URLSearchParams({ q: text });
  return callApi<{ people: Person[]; hasMore: boolean }>(`/users/search?${query}`, { signal });
}

export async function fetchSuggestions(signal: AbortSignal): Promise<Person[]> {
  const { people } = await callApi<{ people: Person[] }>('/users/suggestions', { signal });
  return people;
}

export async function fetchProfile(id: string, signal: AbortSignal): Promise<Profile> {
  const { user } = await callApi<{ user: Profile }>(`/users/${encodeURIComponent(id)}`, { signal });
  return user;
}
