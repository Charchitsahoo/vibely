import { divIcon, type LatLng, type Marker as LeafletMarker } from 'leaflet';
import { type FocusEvent, type ReactNode, use, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Marker, useMap } from 'react-leaflet';
import type { Coordinates } from '../../types/person';
import { toLatLng } from './map-view';
import { RevealContext } from './reveal-context';

/** As long as the transition in map.css. */
const GLIDE_MS = 1_000;

interface HtmlMarkerProps {
  spot: Coordinates;
  /** Markers with a higher number cover the others. */
  layer?: number;
  onPress: () => void;
  /** Should contain a button, which makes the marker work with a keyboard. */
  children: ReactNode;
}

/** A place on the map with React content. The content stands on top of the spot. */
export function HtmlMarker({ spot, layer = 0, onPress, children }: HtmlMarkerProps) {
  const { latitude, longitude } = spot;
  const reveal = use(RevealContext);
  const [element] = useState(() => document.createElement('div'));
  const icon = useMemo(
    () => divIcon({ html: element, className: 'map-marker', iconSize: [0, 0] }),
    [element],
  );
  const position = useMemo(() => toLatLng({ latitude, longitude }), [latitude, longitude]);

  // Glides to a new spot. The transition must not be there at any other time, because
  // Leaflet also moves markers when the map is zoomed.
  const map = useMap();
  const markerRef = useRef<LeafletMarker>(null);
  const lastPosition = useRef<LatLng>(position);
  useEffect(() => {
    const marker = markerRef.current?.getElement();
    if (!marker || lastPosition.current === position) return;
    lastPosition.current = position;
    const stop = () => marker.classList.remove('is-gliding');
    marker.classList.add('is-gliding');
    const timer = window.setTimeout(stop, GLIDE_MS);
    map.once('zoomstart', stop);
    return () => {
      window.clearTimeout(timer);
      map.off('zoomstart', stop);
      stop();
    };
  }, [map, position]);

  function handleFocus(event: FocusEvent) {
    // Only for the keyboard. Moving the map during a click would make the click miss.
    if (event.target.matches(':focus-visible')) reveal(spot);
  }

  return (
    <>
      <Marker
        ref={markerRef}
        position={position}
        icon={icon}
        // The button inside takes the focus instead.
        keyboard={false}
        riseOnHover
        zIndexOffset={layer * 1000}
        // Leaflet tells a click from the end of a drag, which the button could not.
        eventHandlers={{ click: onPress }}
      />
      {createPortal(<div onFocus={handleFocus}>{children}</div>, element)}
    </>
  );
}
