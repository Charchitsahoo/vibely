import type { Person, PersonOnMap } from '../../types/person';
import { countPeople } from '../../utils/format';
import { Button } from '../ui/Button';
import { PersonRow, PersonRowSkeletons } from './PersonRow';

interface ExplorePanelProps {
  /** The people on the visible part of the map. */
  people: readonly PersonOnMap[];
  /** Whether there are even more people than the ones in the list. */
  hasMore: boolean;
  loading: boolean;
  /** Whether zooming out would bring more people into view. */
  canShowMore: boolean;
  onSelect: (person: Person) => void;
  onShowEveryone: () => void;
}

/** Lists everyone in view, which also makes the map usable without seeing it. */
export function ExplorePanel(props: ExplorePanelProps) {
  const { people, hasMore, loading, canShowMore, onSelect, onShowEveryone } = props;

  return (
    <div className="p-5">
      <h2 className="pr-10 text-heading">In this area</h2>
      {loading ? (
        <div className="-mx-2 mt-4">
          <PersonRowSkeletons count={4} />
        </div>
      ) : (
        <>
          <p role="status" className="mt-1 text-ink-soft">
            {people.length > 0
              ? `${hasMore ? 'More than ' : ''}${countPeople(people.length)}`
              : "There's nobody on this part of the map."}
          </p>
          <ul className="-mx-2 mt-3">
            {people.map((person) => (
              <li key={person.id}>
                <PersonRow person={person} onSelect={onSelect} />
              </li>
            ))}
          </ul>
          {canShowMore && (
            <Button variant="secondary" className="mt-3" onClick={onShowEveryone}>
              Show everyone
            </Button>
          )}
        </>
      )}
    </div>
  );
}
