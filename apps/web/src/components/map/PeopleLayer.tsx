import { useMemo } from 'react';
import { useMap } from 'react-leaflet';
import { MAX_ZOOM } from '../../config/map';
import type { PersonOnMap } from '../../types/person';
import { groupNearby } from '../../utils/group-nearby';
import { type MapView, toLatLng } from './map-view';
import { GroupMarker, PersonMarker } from './markers';

/** Markers that are closer together than this many pixels become a group. */
const GROUP_DISTANCE = 64;

interface PeopleLayerProps {
  people: readonly PersonOnMap[];
  view: MapView;
  selected: PersonOnMap | null;
  showNames: boolean;
  onSelect: (person: PersonOnMap) => void;
  /** Asks to show all of these people, as close as possible. */
  onZoomIn: (people: readonly PersonOnMap[]) => void;
}

export function PeopleLayer(props: PeopleLayerProps) {
  const { people, view, selected, showNames, onSelect, onZoomIn } = props;
  const map = useMap();
  const { zoom, bounds } = view;
  const selectedId = selected?.id;

  const groups = useMemo(() => {
    const others = people
      .filter((person) => person.id !== selectedId)
      // A fixed order keeps the groups the same when the list is loaded again.
      .sort((a, b) => (a.id < b.id ? -1 : 1));
    // There is no way to zoom in any further, so everyone gets their own marker.
    const distance = zoom >= MAX_ZOOM ? 0 : GROUP_DISTANCE;
    return groupNearby(others, ({ location }) => map.project(toLatLng(location), zoom), distance);
  }, [map, people, selectedId, zoom]);

  // Markers just outside the screen are kept, because the map can be dragged.
  const surroundings = bounds.pad(0.5);
  const visible = groups.filter(([first]) => surroundings.contains(toLatLng(first.location)));
  // Part of the same list, so that a marker stays the same element when it gets selected.
  if (selected) visible.push([selected]);

  return visible.map((members) =>
    members.length === 1 ? (
      <PersonMarker
        key={members[0].id}
        person={members[0]}
        selected={members[0] === selected}
        showName={showNames}
        onSelect={onSelect}
      />
    ) : (
      <GroupMarker
        key={`group ${members[0].id}`}
        people={members}
        onOpen={() => onZoomIn(members)}
      />
    ),
  );
}
