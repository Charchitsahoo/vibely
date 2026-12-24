import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { useDismiss } from '../../hooks/useDismiss';
import { useRequest } from '../../hooks/useRequest';
import { searchPeople } from '../../services/people';
import type { Person } from '../../types/person';
import { cn } from '../../utils/cn';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { LoadProblem } from '../ui/LoadProblem';
import { PersonRow, PersonRowSkeletons } from './PersonRow';

interface PeopleSearchProps {
  onSelect: (person: Person) => void;
  className?: string;
}

export function PeopleSearch({ onSelect, className }: PeopleSearchProps) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsId = useId();
  const query = text.trim().replace(/^@/, '');
  const showResults = open && query !== '';

  useDismiss(rootRef, showResults, () => setOpen(false));

  /** Moves through the results with the arrow keys. */
  function handleKeyDown(event: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !showResults) return;
    const stops = [
      inputRef.current,
      ...(rootRef.current?.querySelectorAll<HTMLElement>('li button') ?? []),
    ];
    const index = stops.indexOf(document.activeElement as HTMLElement);
    event.preventDefault();
    stops[index + step]?.focus();
  }

  return (
    <div
      ref={rootRef}
      role="search"
      className={cn('relative', className)}
      onKeyDown={handleKeyDown}
    >
      <Icon
        name="search"
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-mute"
      />
      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        maxLength={40}
        aria-label="Search people"
        aria-controls={showResults ? resultsId : undefined}
        placeholder="Search people"
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
        }}
        className="h-11 w-full rounded-full bg-transparent pr-12 pl-11 placeholder:text-ink-mute focus-visible:outline-offset-0"
      />
      {text && (
        <IconButton
          icon="close"
          label="Clear search"
          className="absolute top-0 right-0"
          onClick={() => {
            setText('');
            inputRef.current?.focus();
          }}
        />
      )}
      {showResults && (
        <div
          id={resultsId}
          className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-20 max-h-[min(26rem,60dvh)] overflow-y-auto rounded-3xl border border-white/10 bg-surface p-2 shadow-float"
        >
          <SearchResults
            query={query}
            onSelect={(person) => {
              setOpen(false);
              onSelect(person);
            }}
          />
        </div>
      )}
    </div>
  );
}

function SearchResults({
  query,
  onSelect,
}: {
  query: string;
  onSelect: PeopleSearchProps['onSelect'];
}) {
  const { data, error, loading, reload } = useRequest(
    query,
    (signal) => searchPeople(query, signal),
    { delay: 250 },
  );

  if (error) return <LoadProblem message={error.message} onRetry={reload} />;
  if (!data) return <PersonRowSkeletons />;

  return (
    <div className={cn('transition-opacity duration-200', loading && 'opacity-60')}>
      <p role="status" className={data.people.length > 0 ? 'sr-only' : 'px-3 py-4 text-ink-soft'}>
        {data.people.length > 0
          ? `${data.people.length} results`
          : 'Nobody found. People only show up here if they let everyone see them.'}
      </p>
      <ul>
        {data.people.map((person) => (
          <li key={person.id}>
            <PersonRow person={person} onSelect={onSelect} />
          </li>
        ))}
      </ul>
      {data.hasMore && (
        <p className="px-3 py-2 text-sm text-ink-mute">Keep typing to narrow it down.</p>
      )}
    </div>
  );
}
