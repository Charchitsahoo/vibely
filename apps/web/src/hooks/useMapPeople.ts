import { useEffect, useEffectEvent, useState } from 'react';
import { getArea, type MapView } from '../components/map/map-view';
import { NEARBY_RADIUS_KM } from '../config/map';
import { fetchMapPeople } from '../services/people';
import type { Coordinates, PersonOnMap } from '../types/person';
import { useRequest } from './useRequest';

const NOBODY: PersonOnMap[] = [];
/** People can leave the map at any time, so an older list is loaded again. */
const OUTDATED_AFTER_MS = 60_000;

export interface PeopleFilter {
  /** Only people around this spot. */
  near: Coordinates | null;
  /** Days since the last update, or null for any time. */
  updatedWithin: number | null;
}

/**
 * Loads the people on the map: everyone at once, or only those in view when there are too
 * many for a single answer.
 */
export function useMapPeople({ near, updatedWithin }: PeopleFilter, view: MapView | null) {
  const [crowded, setCrowded] = useState(false);
  const [loadedAt, setLoadedAt] = useState(0);

  const nearArea = near && { ...near, radiusKm: NEARBY_RADIUS_KM };
  const partial = !nearArea && crowded;
  const area = nearArea ?? (partial && view ? getArea(view) : null);
  const query = { area, updatedWithin };

  const { data, error, loading, reload } = useRequest(
    JSON.stringify(query),
    async (signal) => {
      const result = await fetchMapPeople(query, signal);
      if (result.hasMore) setCrowded(true);
      setLoadedAt(Date.now());
      return result;
    },
    { delay: area ? 300 : 0 },
  );

  const reloadIfOutdated = useEffectEvent(() => {
    if (document.visibilityState === 'visible' && Date.now() - loadedAt > OUTDATED_AFTER_MS) {
      reload();
    }
  });

  useEffect(() => {
    const handleChange = () => reloadIfOutdated();
    document.addEventListener('visibilitychange', handleChange);
    return () => document.removeEventListener('visibilitychange', handleChange);
  }, []);

  return {
    people: data?.people ?? NOBODY,
    hasMore: data?.hasMore ?? false,
    /** Whether these are only the people in view, because there are too many of them. */
    partial,
    ready: data !== undefined,
    error,
    loading,
    reload,
  };
}
