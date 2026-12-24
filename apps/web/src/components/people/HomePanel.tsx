import { type ReactNode, useId, useState } from 'react';
import { useAccount } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { fetchSuggestions } from '../../services/people';
import type { Person } from '../../types/person';
import { LocationCard } from '../location/LocationCard';
import { LoadProblem } from '../ui/LoadProblem';
import { PersonRow, PersonRowSkeletons } from './PersonRow';

const NEW_ACCOUNT_MS = 10 * 60 * 1000;

interface HomePanelProps {
  onSelect: (person: Person) => void;
}

/** What people see next to the map when they open Vibely. */
export function HomePanel({ onSelect }: HomePanelProps) {
  const user = useAccount();
  const [openedAt] = useState(() => Date.now());
  const isNew = openedAt - Date.parse(user.createdAt) < NEW_ACCOUNT_MS;

  return (
    <div className="grid gap-6 p-5">
      <h2 className="pr-10 text-heading wrap-anywhere">
        {isNew ? 'Welcome to Vibely' : 'Welcome back'}, {user.displayName}.
      </h2>
      <LocationCard />
      <PanelSection title="Online now">
        {/* Nobody is shown as online until the API really knows it. */}
        <p className="text-[0.9375rem] text-ink-soft">
          Vibely can't tell who is online yet. Your people will light up here once it can.
        </p>
      </PanelSection>
      <Suggestions onSelect={onSelect} />
    </div>
  );
}

function Suggestions({ onSelect }: HomePanelProps) {
  const { data, error, reload } = useRequest('suggestions', fetchSuggestions);

  return (
    <PanelSection title="Suggested people">
      {error && <LoadProblem message={error.message} onRetry={reload} />}
      {!data && !error && <PersonRowSkeletons />}
      {data?.length === 0 && (
        <p className="text-[0.9375rem] text-ink-soft">
          Nobody to suggest yet. People appear here when they let everyone see them.
        </p>
      )}
      <ul className="-mx-2">
        {data?.map((person) => (
          <li key={person.id}>
            <PersonRow person={person} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    </PanelSection>
  );
}

function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();

  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-2 font-sans text-base font-semibold">
        {title}
      </h3>
      {children}
    </section>
  );
}
