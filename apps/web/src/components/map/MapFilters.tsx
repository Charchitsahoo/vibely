import { useId, useRef, useState } from 'react';
import { NEARBY_RADIUS_KM } from '../../config/map';
import { useDismiss } from '../../hooks/useDismiss';
import { cn } from '../../utils/cn';
import { ChoiceGroup } from '../ui/ChoiceGroup';
import { IconButton } from '../ui/IconButton';
import { Switch } from '../ui/Switch';
import { DEFAULT_FILTERS, type Filters, isFiltered } from './filters';

const PLACES = [
  { value: 'anywhere', label: 'Anywhere' },
  { value: 'nearby', label: 'Near me' },
] as const;

const TIMES = [
  { value: 'any', label: 'Any time' },
  { value: 'week', label: 'This week' },
  { value: 'day', label: 'Today' },
] as const;

interface MapFiltersProps {
  filters: Filters;
  /** Distances need a spot to start from. */
  canFilterNearby: boolean;
  onChange: (filters: Filters) => void;
}

/** A button that opens the choices for what the map shows. */
export function MapFilters({ filters, canFilterNearby, onChange }: MapFiltersProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const active = isFiltered(filters);

  useDismiss(ref, open, () => setOpen(false));

  return (
    <div ref={ref}>
      <IconButton
        icon="filter"
        label={active ? 'Filters, some are on' : 'Filters'}
        className={cn(active && 'text-violet-bright')}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          id={id}
          role="group"
          aria-label="Filters"
          className="absolute top-[calc(100%+0.75rem)] right-0 z-20 grid max-h-[calc(100dvh-12.5rem)] w-[min(20rem,calc(100vw-1.5rem))] gap-5 overflow-y-auto rounded-3xl border border-white/10 bg-surface p-5 shadow-float"
        >
          <div>
            <ChoiceGroup
              legend="Where"
              options={PLACES}
              value={filters.place}
              onChange={(place) => {
                if (place === 'anywhere' || canFilterNearby) onChange({ ...filters, place });
              }}
              describedBy={`${id}-place`}
            />
            <p id={`${id}-place`} className="mt-2 text-sm text-ink-mute">
              {canFilterNearby
                ? `Near me is up to ${NEARBY_RADIUS_KM} km from your spot.`
                : 'Share your location to look for people near you.'}
            </p>
          </div>
          <ChoiceGroup
            legend="Spot updated"
            options={TIMES}
            value={filters.time}
            onChange={(time) => onChange({ ...filters, time })}
          />
          <div className="flex items-center justify-between gap-4">
            <span id={`${id}-names`} className="font-semibold">
              Always show names
            </span>
            <Switch
              checked={filters.showNames}
              onChange={(showNames) => onChange({ ...filters, showNames })}
              labelledBy={`${id}-names`}
            />
          </div>
          {active && (
            <button
              type="button"
              className="justify-self-start rounded font-semibold text-violet-soft hover:text-ink"
              onClick={() => onChange({ ...DEFAULT_FILTERS, showNames: filters.showNames })}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
