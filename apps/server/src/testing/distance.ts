import type { Coordinates } from '../types/user.ts';

const EARTH_RADIUS_KM = 6378.1;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Distance over the surface of the earth, using the haversine formula. */
export function getDistanceKm(a: Coordinates, b: Coordinates): number {
  const latitude = toRadians(b.latitude - a.latitude) / 2;
  const longitude = toRadians(b.longitude - a.longitude) / 2;
  const h =
    Math.sin(latitude) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(longitude) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}
