import { TILES } from '../../config/map';

/** The credit that OpenStreetMap and other providers require. It must always be visible. */
export function MapAttribution() {
  return (
    <p className="rounded-full bg-night/85 px-2.5 py-0.5 text-xs text-ink-soft [&_a]:hover:text-ink [&_a]:hover:underline">
      <a href="https://leafletjs.com" target="_blank" rel="noopener">
        Leaflet
      </a>
      {' | '}
      {/* Comes from our own configuration, never from people using the app. */}
      <span dangerouslySetInnerHTML={{ __html: TILES.attribution }} />
    </p>
  );
}
