import { AnimatePresence } from 'framer-motion';
import * as m from 'framer-motion/m';
import { type LatLngBounds, latLngBounds, type Map as LeafletMap } from 'leaflet';
import { type ReactNode, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { Link, useLocation, useMatch } from 'react-router';
import { EXPLORE, HOME } from '../components/layout/navigation';
import { ControlGroup } from '../components/map/ControlGroup';
import { DAYS, DEFAULT_FILTERS, isFiltered } from '../components/map/filters';
import { FLOATING } from '../components/map/floating';
import { getPadding, type MapView, toLatLng } from '../components/map/map-view';
import { MapAttribution } from '../components/map/MapAttribution';
import { MapFilters } from '../components/map/MapFilters';
import { MapStatus } from '../components/map/MapStatus';
import { MapTiles, type TilesState } from '../components/map/MapTiles';
import { ApproximateArea, YouMarker } from '../components/map/markers';
import { PeopleLayer } from '../components/map/PeopleLayer';
import { RevealContext } from '../components/map/reveal-context';
import { SocialMap } from '../components/map/SocialMap';
import { ExplorePanel } from '../components/people/ExplorePanel';
import { HomePanel } from '../components/people/HomePanel';
import { PeopleSearch } from '../components/people/PeopleSearch';
import { ProfilePreview } from '../components/people/ProfilePreview';
import { ActionMenu } from '../components/social/ActionMenu';
import { GiftFlights } from '../components/social/GiftFlights';
import { NotificationBell } from '../components/social/NotificationBell';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { IconButton } from '../components/ui/IconButton';
import { LogoMark } from '../components/ui/Logo';
import { MAX_ZOOM, MIN_ZOOM, PERSON_ZOOM } from '../config/map';
import { useAccount } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLocationSharing } from '../hooks/useLocationSharing';
import { useMapPeople } from '../hooks/useMapPeople';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useLiveState } from '../hooks/usePresence';
import { useSocket } from '../hooks/useSocket';
import { type Coordinates, isOnMap, type Person, type PersonOnMap } from '../types/person';
import { cn } from '../utils/cn';
import { EASE_SOFT } from '../utils/motion';

/** Without the empty areas around the poles. */
const WORLD = latLngBounds([-60, -180], [80, 180]);

interface Selection {
  person: Person;
  /** Whether to go to this person, or only to make sure that their marker is not covered. */
  fly: boolean;
}

/** The dashboard and the explore page: one map with different things next to it. */
export function MapPage() {
  const exploring = useMatch(EXPLORE.to) !== null;
  useDocumentTitle(exploring ? EXPLORE.label : HOME.label);

  const user = useAccount();
  const { openDialog, shares } = useLocationSharing();
  const isWide = useMediaQuery('(width >= 64rem)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const [map, setMap] = useState<LeafletMap | null>(null);
  const [view, setView] = useState<MapView | null>(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [panelOpen, setPanelOpen] = useState(isWide);
  // Other pages can lead to a person on the map.
  const { state } = useLocation() as { state: { person?: Person } | null };
  const [selection, setSelection] = useState<Selection | null>(() =>
    state?.person ? { person: state.person, fly: true } : null,
  );
  const [tiles, setTiles] = useState<TilesState>('loading');
  const [tilesAttempt, setTilesAttempt] = useState(0);

  const [shownPage, setShownPage] = useState(exploring);
  if (shownPage !== exploring) {
    setShownPage(exploring);
    setSelection(null);
  }

  const openAreaRef = useRef<HTMLDivElement>(null);
  const besidePanelRef = useRef<HTMLDivElement>(null);

  const spot = user.location;
  const near = filters.place === 'nearby' ? spot : null;
  const { people, hasMore, partial, ready, error, loading, reload } = useMapPeople(
    { near, updatedWithin: DAYS[filters.time] },
    view,
  );
  // Both of these may have newer details than the search result someone was selected from.
  const selectedId = selection?.person.id ?? '';
  const selectedSpot = useLiveState(({ spots }) => spots.get(selectedId));
  const selected =
    selection &&
    (people.find(({ id }) => id === selectedId) ??
      (selectedSpot
        ? (selectedSpot.person ?? { ...selection.person, location: null })
        : selection.person));
  const selectedOnMap = selected && isOnMap(selected) ? selected : null;
  const peopleInView = view
    ? people.filter(({ location }) => view.bounds.contains(toLatLng(location)))
    : [];

  const getOpenAreas = () => [openAreaRef.current, besidePanelRef.current];

  function moveTo(bounds: LatLngBounds, maxZoom: number) {
    if (!map) return;
    const options = { ...getPadding(map, getOpenAreas()), maxZoom };
    if (reducedMotion) map.fitBounds(bounds, { ...options, animate: false });
    else map.flyToBounds(bounds, { ...options, duration: 1.2 });
  }

  function showSpot(target: Coordinates) {
    const zoom = Math.max(PERSON_ZOOM, map?.getZoom() ?? 0);
    moveTo(toLatLng(target).toBounds(1), zoom);
  }

  function reveal(target: Coordinates) {
    if (!map) return;
    const options = { ...getPadding(map, getOpenAreas()), animate: !reducedMotion };
    map.panInside(toLatLng(target), options);
  }

  function showEveryone() {
    const spots = [...people.map(({ location }) => location), ...(spot ? [spot] : [])];
    if (spots.length > 0) moveTo(latLngBounds(spots.map(toLatLng)), PERSON_ZOOM);
  }

  // The list has nobody from outside the visible part when there are too many people.
  const zoomOut = () => (partial ? moveTo(WORLD, MIN_ZOOM) : showEveryone());

  // Home starts at your own spot. Explore, or Home without a spot, starts with everyone.
  const canStart = map !== null && (ready || (!exploring && spot !== null));

  function findSpot(id: string): Coordinates | null {
    if (id === user.id) return spot;
    return (
      [...people, ...(selectedOnMap ? [selectedOnMap] : [])].find((p) => p.id === id)?.location ??
      null
    );
  }

  const start = useEffectEvent(() => {
    if (selection && isOnMap(selection.person)) showSpot(selection.person.location);
    else if (!exploring && spot) showSpot(spot);
    else showEveryone();
  });
  useEffect(() => {
    if (canStart) start();
  }, [canStart, exploring]);

  const showSelection = useEffectEvent(({ person, fly }: Selection) => {
    if (!isOnMap(person)) return;
    if (fly) showSpot(person.location);
    else reveal(person.location);
  });
  useEffect(() => {
    if (selection) showSelection(selection);
  }, [selection]);

  // Goes to your own spot when you start sharing. Later, the map stays where you left it.
  const lastShareRef = useRef(shares);
  const showOwnSpot = useEffectEvent(() => {
    if (spot) showSpot(spot);
  });
  useEffect(() => {
    if (shares !== lastShareRef.current) showOwnSpot();
    lastShareRef.current = shares;
  }, [shares]);

  const findPerson = (person: Person) => setSelection({ person, fly: true });
  const selectMarker = useCallback(
    (person: PersonOnMap) => setSelection({ person, fly: false }),
    [],
  );

  function togglePanel() {
    setPanelOpen(selection !== null || !panelOpen);
    setSelection(null);
  }

  /** Someone left the map or appeared on it since the list was loaded. */
  function updateSelection() {
    setSelection((current) => {
      return current && { person: { ...current.person, location: null }, fly: false };
    });
    reload();
  }

  return (
    <main className="h-[calc(100dvh-var(--spacing-bottom-nav)-env(safe-area-inset-bottom))] lg:h-dvh lg:py-3 lg:pr-3">
      <h1 className="sr-only">{exploring ? 'Explore the map' : 'Home'}</h1>
      <div className="relative isolate size-full overflow-clip lg:rounded-stage lg:border lg:border-white/10">
        <div className="absolute inset-0 -z-10">
          <RevealContext value={reveal}>
            <SocialMap
              ref={setMap}
              start={exploring ? null : spot}
              reducedMotion={reducedMotion}
              onViewChange={setView}
              onClick={() => setSelection(null)}
            >
              <MapTiles key={tilesAttempt} onFinish={setTiles} />
              {spot && <ApproximateArea spot={spot} />}
              {spot && <YouMarker user={user} spot={spot} onOpen={openDialog} />}
              <GiftFlights findSpot={findSpot} />
              {selectedOnMap && <ApproximateArea spot={selectedOnMap.location} />}
              {view && (
                <PeopleLayer
                  people={people}
                  view={view}
                  selected={selectedOnMap}
                  showNames={filters.showNames}
                  onSelect={selectMarker}
                  onZoomIn={(members) => {
                    const spots = members.map(({ location }) => toLatLng(location));
                    moveTo(latLngBounds(spots), MAX_ZOOM);
                  }}
                />
              )}
            </SocialMap>
          </RevealContext>
        </div>

        <div className="pointer-events-none flex size-full flex-col beside:flex-row beside:gap-3 beside:p-3">
          <div
            ref={besidePanelRef}
            className="flex min-h-0 min-w-0 grow flex-col gap-2.5 p-3 beside:p-0"
          >
            <div className="z-10 flex flex-wrap gap-2.5">
              <div className={cn('pointer-events-auto flex w-full items-center lg:w-80', FLOATING)}>
                <Link to={HOME.to} aria-label="Vibely home" className="ml-3 rounded-lg lg:hidden">
                  <LogoMark className="size-7" />
                </Link>
                <PeopleSearch onSelect={findPerson} className="min-w-0 grow" />
                <NotificationBell className="lg:hidden" />
              </div>
              {/* Makes room for the selected person on small screens. */}
              <div
                className={cn(
                  'flex grow flex-wrap gap-2.5 *:pointer-events-auto',
                  selected && 'max-lg:hidden',
                )}
              >
                <MapStatus
                  count={people.length}
                  hasMore={hasMore}
                  loading={loading}
                  error={error}
                  partial={partial}
                  filtered={isFiltered(filters)}
                  tiles={tiles}
                  onRetry={reload}
                  onRetryTiles={() => {
                    setTiles('loading');
                    setTilesAttempt((count) => count + 1);
                  }}
                  onShowEveryone={zoomOut}
                  onClearFilters={() =>
                    setFilters({ ...DEFAULT_FILTERS, showNames: filters.showNames })
                  }
                />
                <div className="ml-auto">
                  <ControlGroup label="What to show">
                    <MapFilters
                      filters={filters}
                      canFilterNearby={spot !== null}
                      onChange={setFilters}
                    />
                    <IconButton
                      icon="users"
                      label={
                        panelOpen && !selection
                          ? 'Hide the list of people'
                          : 'Show the list of people'
                      }
                      aria-pressed={panelOpen && !selection}
                      onClick={togglePanel}
                    />
                  </ControlGroup>
                </div>
              </div>
            </div>

            <div ref={openAreaRef} className="min-h-0 grow" />

            {/* On small screens, a sheet leaves too little of the map to have these as well. */}
            <div
              className={cn(
                'flex flex-wrap items-center justify-between gap-2.5 *:pointer-events-auto',
                (panelOpen || selected) && 'max-lg:hidden',
              )}
            >
              <div className="flex gap-2.5">
                <SharingButton onOpen={openDialog} />
                {spot && <ActionMenu />}
              </div>
              <ControlGroup label="Move the map">
                <IconButton
                  icon="minus"
                  label="Zoom out"
                  aria-disabled={view !== null && view.zoom <= MIN_ZOOM}
                  onClick={() => map?.zoomOut()}
                />
                <IconButton
                  icon="plus"
                  label="Zoom in"
                  aria-disabled={view !== null && view.zoom >= MAX_ZOOM}
                  onClick={() => map?.zoomIn()}
                />
                <IconButton
                  icon="locate"
                  label="Go to my spot"
                  onClick={() => (spot ? showSpot(spot) : openDialog())}
                />
              </ControlGroup>
            </div>
            <div className="flex *:pointer-events-auto">
              <MapAttribution />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {(panelOpen || selected) && (
              <SidePanel key="panel">
                {selected && (
                  <ProfilePreview
                    key={selected.id}
                    person={selected}
                    onClose={() => setSelection(null)}
                    onShowOnMap={() => findPerson(selected)}
                    onOutdated={updateSelection}
                  />
                )}
                {/* Stays in place below the preview, so closing it leads back to the list. */}
                {panelOpen && (
                  <div
                    hidden={selected !== null}
                    className="relative max-h-full overflow-y-auto overscroll-contain"
                  >
                    <IconButton
                      icon="close"
                      label="Hide the list of people"
                      className="absolute top-3 right-3"
                      onClick={() => setPanelOpen(false)}
                    />
                    {exploring ? (
                      <ExplorePanel
                        people={peopleInView}
                        hasMore={hasMore}
                        loading={!ready && !error}
                        canShowMore={partial || peopleInView.length < people.length}
                        onSelect={findPerson}
                        onShowEveryone={zoomOut}
                      />
                    ) : (
                      <HomePanel onSelect={findPerson} />
                    )}
                  </div>
                )}
              </SidePanel>
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}

/** Next to the map if there is room. Otherwise a sheet that rises from the bottom. */
function SidePanel({ children }: { children: ReactNode }) {
  const away = { opacity: 0, y: 48 };

  return (
    <m.aside
      aria-label="People"
      initial={away}
      animate={{ opacity: 1, y: 0 }}
      exit={{ ...away, transition: { duration: 0.18 } }}
      transition={{ duration: 0.4, ease: EASE_SOFT }}
      className="pointer-events-auto flex shrink-0 flex-col overflow-hidden border-white/10 bg-surface shadow-float max-h-[55%] rounded-t-tile border-t beside:max-h-full beside:w-84 beside:self-start beside:rounded-tile beside:border"
    >
      {children}
    </m.aside>
  );
}

/** Shows whether other people can see you, and leads to the settings for it. */
function SharingButton({ onOpen }: { onOpen: () => void }) {
  const { locationSharing, location } = useAccount();
  const { audience, tracking } = useLocationSharing();
  const isConnected = useSocket().state === 'connected';
  const visible = location !== null && audience !== 'hidden';
  const isLive = tracking === 'live' && isConnected;

  if (!locationSharing) {
    return (
      <Button aria-label="Share my location" onClick={onOpen}>
        <Icon name="pin" />
        <span>
          Share <span className="max-[22rem]:hidden">my location</span>
        </span>
      </Button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'flex h-11 items-center gap-2.5 px-4 font-semibold transition-colors duration-300 hover:bg-night',
        FLOATING,
      )}
    >
      <Icon name={visible ? 'eye' : 'eye-off'} className="size-5 text-violet-bright" />
      {visible ? (isLive ? 'Sharing live' : 'On the map') : 'Hidden'}
    </button>
  );
}
