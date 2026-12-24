export interface Filters {
  place: 'anywhere' | 'nearby';
  time: 'any' | 'week' | 'day';
  /** Without this, names only appear on the marker people point at or select. */
  showNames: boolean;
}

export const DEFAULT_FILTERS: Filters = { place: 'anywhere', time: 'any', showNames: false };

/** Days that each choice looks back. */
export const DAYS: Record<Filters['time'], number | null> = { any: null, week: 7, day: 1 };

/** Whether the filters leave anybody out. */
export function isFiltered({ place, time }: Filters): boolean {
  return place !== 'anywhere' || time !== 'any';
}
