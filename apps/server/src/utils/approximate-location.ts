import type { Coordinates } from '../types/user.ts';
import { sha256 } from './tokens.ts';

const KM_PER_DEGREE = 111.32;
const CELL_SIZE_KM = 1.5;
/** Share of a cell that stays free along each edge. */
const MARGIN = 0.15;

/** Five decimals are about a metre, which is plenty for an approximate spot. */
function round(degrees: number): number {
  return Math.round(degrees * 1e5) / 1e5;
}

/**
 * Replaces an exact position with a spot nearby that is safe to store and to show.
 *
 * The world is divided into cells of 1.5 by 1.5 km. The spot lies somewhere in the same
 * cell as the real position, at most 2 km away from it. Its place is different for each
 * person and only changes when they move to another cell. Random offsets would be weaker:
 * the average of many updates would reveal the real position.
 */
export function toApproximateSpot(
  personId: string,
  { latitude, longitude }: Coordinates,
): Coordinates {
  const rows = Math.ceil((180 * KM_PER_DEGREE) / CELL_SIZE_KM);
  const rowHeight = 180 / rows;
  const row = Math.min(Math.floor((latitude + 90) / rowHeight), rows - 1);
  const south = row * rowHeight - 90;

  // Meridians meet at the poles, so rows need fewer columns the closer they are to one.
  const middle = ((south + rowHeight / 2) * Math.PI) / 180;
  const columns = Math.ceil((360 * KM_PER_DEGREE * Math.cos(middle)) / CELL_SIZE_KM);
  const columnWidth = 360 / columns;
  // The longitudes 180 and -180 are the same line.
  const column = Math.floor((longitude + 180) / columnWidth) % columns;
  const west = column * columnWidth - 180;

  const hash = sha256(`${personId}:${row}:${column}`);
  const pickPlace = (offset: number) =>
    MARGIN + (hash.readUInt32BE(offset) / 2 ** 32) * (1 - 2 * MARGIN);

  return {
    latitude: round(south + pickPlace(0) * rowHeight),
    longitude: round(west + pickPlace(4) * columnWidth),
  };
}
