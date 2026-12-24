import { useMemo, useRef } from 'react';
import { TileLayer } from 'react-leaflet';
import { MAX_ZOOM, TILES } from '../../config/map';

export type TilesState = 'loading' | 'ready' | 'failed';

interface MapTilesProps {
  /** Called whenever the visible part is done. It has failed if nothing at all was loaded. */
  onFinish: (state: TilesState) => void;
}

/** The images that make up the map. */
export function MapTiles({ onFinish }: MapTilesProps) {
  const countRef = useRef({ loaded: 0, failed: 0 });
  const eventHandlers = useMemo(
    () => ({
      loading: () => {
        countRef.current = { loaded: 0, failed: 0 };
      },
      tileload: () => {
        countRef.current.loaded += 1;
      },
      tileerror: () => {
        countRef.current.failed += 1;
      },
      load: () => {
        const { loaded, failed } = countRef.current;
        onFinish(failed > 0 && loaded === 0 ? 'failed' : 'ready');
      },
    }),
    [onFinish],
  );

  return (
    <TileLayer
      url={TILES.url}
      maxZoom={MAX_ZOOM}
      // OpenStreetMap asks to be told which site its tiles are used on.
      referrerPolicy="strict-origin-when-cross-origin"
      // Skips most of what the map only passes on its way to another place. This halves the
      // work for the tile server.
      updateWhenZooming={false}
      updateInterval={500}
      eventHandlers={eventHandlers}
    />
  );
}
