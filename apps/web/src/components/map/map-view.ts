import { type LatLng, latLng, type LatLngBounds, type Map as LeafletMap, point } from 'leaflet';
import type { MapArea } from '../../services/people';
import type { Coordinates } from '../../types/person';

/** The part of the world that is on screen. */
export interface MapView {
  zoom: number;
  bounds: LatLngBounds;
}

const LARGEST_RADIUS_KM = 20_000;

export function toLatLng({ latitude, longitude }: Coordinates): LatLng {
  return latLng(latitude, longitude);
}

export function getView(map: LeafletMap): MapView {
  return { zoom: map.getZoom(), bounds: map.getBounds() };
}

/** The smallest circle around everything on screen, which is what the API understands. */
export function getArea({ bounds }: MapView): MapArea {
  const center = bounds.getCenter();
  const { lat, lng } = center.wrap();
  const radiusKm = center.distanceTo(bounds.getNorthEast()) / 1000;
  return {
    latitude: Math.max(-90, Math.min(90, lat)),
    longitude: lng,
    radiusKm: Math.max(1, Math.min(LARGEST_RADIUS_KM, Math.ceil(radiusKm))),
  };
}

/** Room that a marker needs around its spot to be visible as a whole. */
const MARKER_ROOM = { top: 84, side: 48, bottom: 28 };

/**
 * How far to stay away from the edges of the map, so that nothing ends up below a panel.
 * Uses the first of the areas that has enough room for a marker.
 */
export function getPadding(map: LeafletMap, openAreas: ReadonlyArray<Element | null>) {
  const outer = map.getContainer().getBoundingClientRect();
  for (const area of openAreas) {
    if (!area) continue;
    const inner = area.getBoundingClientRect();
    const width = inner.width - 2 * MARKER_ROOM.side;
    const height = inner.height - MARKER_ROOM.top - MARKER_ROOM.bottom;
    if (width < 40 || height < 40) continue;
    return {
      paddingTopLeft: point(
        inner.left - outer.left + MARKER_ROOM.side,
        inner.top - outer.top + MARKER_ROOM.top,
      ),
      paddingBottomRight: point(
        outer.right - inner.right + MARKER_ROOM.side,
        outer.bottom - inner.bottom + MARKER_ROOM.bottom,
      ),
    };
  }
  return {};
}
