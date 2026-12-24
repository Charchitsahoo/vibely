import { useState } from 'react';
import { Link } from 'react-router';
import { useSocial } from '../../hooks/useSocial';
import { useTask } from '../../hooks/useTask';
import {
  acceptFriend,
  dismissRequest,
  requestFriend,
  sendInteraction,
} from '../../services/social';
import type { Expression } from '../../data/expressions';
import type { Person } from '../../types/person';
import type { GiftId, Interaction, ReactionId } from '../../types/social';
import { Button } from '../ui/Button';
import { buttonStyles } from '../ui/button-styles';
import { Notice } from '../ui/Notice';
import { getItem, GIFTS, REACTIONS } from './social-items';

/** Everything people can do with someone they have found. */
export function SocialActions({ person }: { person: Person }) {
  const { friends, getFriendState } = useSocial();
  const { busy, problem, run } = useTask();
  const [sent, setSent] = useState('');
  const { id } = person;

  async function change(request: (id: string) => Promise<unknown>) {
    await run(() => request(id));
    friends.reload();
  }

  async function send(interaction: Interaction) {
    setSent('');
    if (await run(() => sendInteraction(id, interaction))) {
      setSent(`${getItem(interaction).label} sent to ${person.displayName}`);
    }
  }

  const small = 'h-10 px-4';
  const state = getFriendState(id);
  return (
    <div className="mt-5 border-t border-white/10 pt-4">
      <div className="flex flex-wrap gap-2">
        {state === 'none' && (
          <Button
            variant="secondary"
            className={small}
            disabled={busy || !friends.data}
            onClick={() => void change(requestFriend)}
          >
            Add friend
          </Button>
        )}
        {state === 'outgoing' && (
          <Button
            variant="secondary"
            className={small}
            disabled={busy}
            onClick={() => void change(dismissRequest)}
          >
            Cancel request
          </Button>
        )}
        {state === 'incoming' && (
          <>
            <Button className={small} disabled={busy} onClick={() => void change(acceptFriend)}>
              Accept
            </Button>
            <Button
              variant="secondary"
              className={small}
              disabled={busy}
              onClick={() => void change(dismissRequest)}
            >
              Decline
            </Button>
          </>
        )}
        {state === 'friends' && (
          <Link to={`/messages/${id}`} className={buttonStyles('secondary', 'md', small)}>
            Message
          </Link>
        )}
      </div>
      <Choices
        title="Send a reaction"
        items={REACTIONS}
        disabled={busy}
        onSelect={(item: ReactionId) => void send({ kind: 'reaction', item })}
      />
      <Choices
        title="Send a gift"
        items={GIFTS}
        disabled={busy}
        onSelect={(item: GiftId) => void send({ kind: 'gift', item })}
      />
      <p role="status" className="mt-2 min-h-5 text-sm text-ink-soft">
        {sent}
      </p>
      {problem && <Notice tone="problem">{problem}</Notice>}
    </div>
  );
}

interface ChoicesProps<Id extends string> {
  title: string;
  items: Record<Id, Expression>;
  disabled: boolean;
  onSelect: (id: Id) => void;
}

function Choices<Id extends string>({ title, items, disabled, onSelect }: ChoicesProps<Id>) {
  return (
    <div role="group" aria-label={title} className="mt-4">
      <p className="text-sm text-ink-mute">{title}</p>
      <div className="mt-2 flex gap-2">
        {(Object.entries(items) as Array<[Id, Expression]>).map(([id, { label, src }]) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={() => onSelect(id)}
            className="grid size-13 place-items-center rounded-2xl bg-white/6 transition duration-200 hover:bg-white/14 active:scale-90"
          >
            <img src={src} alt="" className="size-8" />
          </button>
        ))}
      </div>
    </div>
  );
}
