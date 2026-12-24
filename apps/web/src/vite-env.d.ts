interface ImportMetaEnv {
  /** Address of the map tiles, with {z}, {x} and {y} in it. */
  readonly VITE_MAP_TILE_URL?: string;
  /** Credit that the tile provider asks for. May contain links. */
  readonly VITE_MAP_TILE_ATTRIBUTION?: string;
}
