import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { getArea, type MapView } from '../components/map/map-view';
import { NEARBY_RADIUS_KM } from '../config/map';
import { mergeSpots } from '../services/live-store';
import { getDistanceKm } from '../services/location-sender';
import { fetchMapPeople } from '../services/people';
import type { Coordinates, PersonOnMap } from '../types/person';
import { useLiveState } from './usePresence';
import { useRequest } from './useRequest';
import { useSocial } from './useSocial';
import { useSocket } from './useSocket';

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
 * many for a single answer. Live updates keep the list current without loading it again.
 */
export function useMapPeople({ near, updatedWithin }: PeopleFilter, view: MapView | null) {
  const [crowded, setCrowded] = useState(false);
  const { reconnections } = useSocket();
  const { friendChanges } = useSocial();
  const spots = useLiveState((state) => state.spots);

  const nearArea = near && { ...near, radiusKm: NEARBY_RADIUS_KM };
  const partial = !nearArea && crowded;
  const area = nearArea ?? (partial && view ? getArea(view) : null);
  const query = { area, updatedWithin };

  const key = JSON.stringify(query);

  const { data, error, loading, reload } = useRequest(
    // Whatever happened while the connection was lost is missing, and friends may see more.
    `${reconnections} ${friendChanges} ${key}`,
    async (signal) => {
      const loadedAt = performance.now();
      const result = await fetchMapPeople(query, signal);
      if (result.hasMore) setCrowded(true);
      return { ...result, loadedAt };
    },
    { delay: area ? 300 : 0 },
  );

  const people = useMemo(() => {
    if (!data) return NOBODY;
    const { area: place, updatedWithin: days } = JSON.parse(key) as typeof query;
    return mergeSpots(
      data,
      spots,
      ({ location }) =>
        (!place || getDistanceKm(place, location) <= place.radiusKm) &&
        (!days || location.updatedDaysAgo < days),
    );
  }, [data, spots, key]);

  const reloadIfOutdated = useEffectEvent(() => {
    const age = performance.now() - (data?.loadedAt ?? 0);
    if (document.visibilityState === 'visible' && age > OUTDATED_AFTER_MS) reload();
  });

  useEffect(() => {
    const handleChange = () => reloadIfOutdated();
    document.addEventListener('visibilitychange', handleChange);
    return () => document.removeEventListener('visibilitychange', handleChange);
  }, []);

  return {
    people,
    hasMore: data?.hasMore ?? false,
    /** Whether these are only the people in view, because there are too many of them. */
    partial,
    ready: data !== undefined,
    error,
    loading,
    reload,
  };
}
