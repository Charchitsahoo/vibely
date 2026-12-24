import { divIcon } from 'leaflet';
import { type FocusEvent, type ReactNode, use, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Marker } from 'react-leaflet';
import type { Coordinates } from '../../types/person';
import { toLatLng } from './map-view';
import { RevealContext } from './reveal-context';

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

  function handleFocus(event: FocusEvent) {
    // Only for the keyboard. Moving the map during a click would make the click miss.
    if (event.target.matches(':focus-visible')) reveal(spot);
  }

  return (
    <>
      <Marker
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
