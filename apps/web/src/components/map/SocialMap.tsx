import type { LatLngBoundsExpression, Map as LeafletMap } from 'leaflet';
import { type ReactNode, type Ref, useEffect, useEffectEvent, useState } from 'react';
import { MapContainer, useMapEvents } from 'react-leaflet';
import { MAX_ZOOM, MIN_ZOOM, PERSON_ZOOM } from '../../config/map';
import type { Coordinates } from '../../types/person';
import '../../styles/map.css';
import { getView, type MapView, toLatLng } from './map-view';

/** The map projection ends here. To the left and right, the world repeats itself. */
const WORLD_EDGES: LatLngBoundsExpression = [
  [-85.06, -100_000],
  [85.06, 100_000],
];

interface MapEventsProps {
  onViewChange: (view: MapView) => void;
  /** Called when someone clicks on the map itself instead of a marker. */
  onClick: () => void;
}

interface SocialMapProps extends MapEventsProps {
  ref: Ref<LeafletMap>;
  /** Where the map opens. Without a spot, it shows the whole world. */
  start: Coordinates | null;
  reducedMotion: boolean;
  /** Layers from React-Leaflet, such as tiles and markers. */
  children: ReactNode;
}

export function SocialMap({ ref, start, reducedMotion, children, ...events }: SocialMapProps) {
  const [opening] = useState(() =>
    start
      ? { center: toLatLng(start), zoom: PERSON_ZOOM }
      : { center: { lat: 20, lng: 0 }, zoom: MIN_ZOOM },
  );

  return (
    <MapContainer
      ref={ref}
      {...opening}
      className="social-map size-full"
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      maxBounds={WORLD_EDGES}
      maxBoundsViscosity={1}
      worldCopyJump
      // The page has its own controls, and shows the credit where panels never cover it.
      zoomControl={false}
      attributionControl={false}
      fadeAnimation={!reducedMotion}
      zoomAnimation={!reducedMotion}
      inertia={!reducedMotion}
    >
      <MapEvents {...events} />
      {children}
    </MapContainer>
  );
}

function MapEvents({ onViewChange, onClick }: MapEventsProps) {
  const map = useMapEvents({
    click: onClick,
    moveend: () => onViewChange(getView(map)),
  });
  const reportStart = useEffectEvent(() => onViewChange(getView(map)));

  useEffect(() => {
    const container = map.getContainer();
    container.setAttribute('role', 'application');
    container.setAttribute(
      'aria-label',
      'Map. Move with the arrow keys, zoom with plus and minus.',
    );
    reportStart();
  }, [map]);

  return null;
}
