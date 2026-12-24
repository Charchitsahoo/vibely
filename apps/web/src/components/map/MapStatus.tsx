import type { ReactNode } from 'react';
import type { ApiError } from '../../services/api';
import { cn } from '../../utils/cn';
import { countPeople } from '../../utils/format';
import { Spinner } from '../ui/Spinner';
import { FLOATING } from './floating';
import type { TilesState } from './MapTiles';

interface MapStatusProps {
  count: number;
  /** Whether there are more people than the ones that were counted. */
  hasMore: boolean;
  loading: boolean;
  error: ApiError | undefined;
  /** Whether only the people in view were counted. */
  partial: boolean;
  /** Whether filters are leaving people out. */
  filtered: boolean;
  /** The images that make up the map. */
  tiles: TilesState;
  onRetry: () => void;
  onRetryTiles: () => void;
  onClearFilters: () => void;
  onShowEveryone: () => void;
}

/** One line about what is on the map, or about what went wrong. */
export function MapStatus(props: MapStatusProps) {
  const { count, hasMore, loading, error, partial, filtered, tiles } = props;

  if (loading) {
    return (
      <Pill>
        <Spinner className="size-4" /> Looking for people
      </Pill>
    );
  }
  if (error) {
    return (
      <Pill>
        People couldn't be loaded <PillButton onClick={props.onRetry}>Try again</PillButton>
      </Pill>
    );
  }
  if (tiles === 'failed') {
    return (
      <Pill>
        The map couldn't be loaded <PillButton onClick={props.onRetryTiles}>Try again</PillButton>
      </Pill>
    );
  }
  if (tiles === 'loading') {
    return (
      <Pill>
        <Spinner className="size-4" /> Loading the map
      </Pill>
    );
  }
  if (count === 0 && partial) {
    return (
      <Pill>
        Nobody in this area <PillButton onClick={props.onShowEveryone}>Show everyone</PillButton>
      </Pill>
    );
  }
  if (count === 0 && filtered) {
    return (
      <Pill>
        Nobody matches <PillButton onClick={props.onClearFilters}>Clear filters</PillButton>
      </Pill>
    );
  }
  if (count === 0) return <Pill>Nobody else is here yet</Pill>;
  return (
    <Pill>
      {hasMore && 'More than '}
      {countPeople(count)} on the map
    </Pill>
  );
}

function Pill({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className={cn(
        'flex h-11 items-center gap-2.5 px-4 text-[0.9375rem] font-semibold whitespace-nowrap',
        FLOATING,
      )}
    >
      {children}
    </p>
  );
}

function PillButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded text-violet-soft underline underline-offset-4 hover:text-ink"
    >
      {children}
    </button>
  );
}
