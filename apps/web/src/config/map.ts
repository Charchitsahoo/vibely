const OPENSTREETMAP = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
};

const { VITE_MAP_TILE_URL: url, VITE_MAP_TILE_ATTRIBUTION: attribution } = import.meta.env;

/** Where the map images come from. Another provider can be set in .env. */
export const TILES = {
  url: url || OPENSTREETMAP.url,
  attribution: attribution || OPENSTREETMAP.attribution,
};

export const MIN_ZOOM = 2;
/** Shows streets, but not single buildings. Spots are approximate, so nobody is "at" one. */
export const MAX_ZOOM = 17;
/** Close enough to recognise the neighbourhood around someone's spot. */
export const PERSON_ZOOM = 13;

/** The real position is at most this far away from the spot on the map. */
export const SPOT_ACCURACY_KM = 2;
export const NEARBY_RADIUS_KM = 50;
