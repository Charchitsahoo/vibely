import { Fragment, type KeyboardEvent, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAccount } from '../../hooks/useAuth';
import { useConversation } from '../../hooks/useConversation';
import { usePresence } from '../../hooks/usePresence';
import { toApiError } from '../../services/api';
import type { Person } from '../../types/person';
import type { Message } from '../../types/social';
import { cn } from '../../utils/cn';
import { formatDay, formatTime } from '../../utils/format';
import { MESSAGES } from '../layout/navigation';
import { PersonAvatar } from '../people/PersonAvatar';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { LoadProblem } from '../ui/LoadProblem';
import { Spinner } from '../ui/Spinner';

const MAX_LENGTH = 1000;

export function Conversation({ friend }: { friend: Person }) {
  const presence = usePresence(friend.id);
  const chat = useConversation(friend.id);
  const { messages, hasMore, status, error, typing } = chat;
  const listRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    await chat.send(text);
    if (listRef.current) listRef.current.scrollTop = 0;
  }

  return (
    <section aria-label={`Chat with ${friend.displayName}`} className="flex size-full flex-col">
      <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <Link
          to={MESSAGES.to}
          aria-label="All messages"
          className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-white/10 lg:hidden"
        >
          <Icon name="arrow-left" />
        </Link>
        <PersonAvatar person={friend} className="w-11" />
        <div className="min-w-0">
          <h2 className="truncate font-sans text-base font-semibold">{friend.displayName}</h2>
          <p className="text-sm text-ink-mute">
            {presence && presence !== 'offline' ? 'Online' : `@${friend.username}`}
          </p>
        </div>
      </header>

      {/* Turned around, so that it starts at the latest message and stays there. */}
      <div
        ref={listRef}
        className="flex min-h-0 grow flex-col-reverse overflow-y-auto overscroll-contain px-4"
      >
        <div className="py-4">
          {error && <LoadProblem message={error.message} onRetry={chat.retry} />}
          {status === 'loading' && (
            <p role="status" className="flex justify-center py-6">
              <Spinner /> <span className="sr-only">Loading messages</span>
            </p>
          )}
          {hasMore && (
            <div className="mb-4 text-center">
              <Button
                variant="secondary"
                className="h-9 px-4"
                disabled={status !== 'ready'}
                onClick={() => void chat.loadOlder()}
              >
                Earlier messages
              </Button>
            </div>
          )}
          {status === 'ready' && !error && messages.length === 0 && (
            <p className="py-6 text-center text-ink-soft">
              This is the start of your chat with {friend.displayName}. Say hello.
            </p>
          )}
          <MessageList messages={messages} />
        </div>
      </div>

      <p role="status" className="h-6 px-5 text-sm text-ink-mute">
        {typing && `${friend.displayName} is typing…`}
      </p>
      <MessageForm onSend={send} onType={chat.announceTyping} />
    </section>
  );
}

function MessageList({ messages }: { messages: readonly Message[] }) {
  const { id: accountId } = useAccount();

  return (
    <ol className="grid gap-1.5" aria-label="Messages">
      {messages.map(({ id, senderId, text, sentAt }, index) => {
        const isOwn = senderId === accountId;
        const day = formatDay(sentAt);
        const previous = messages[index - 1];
        return (
          <Fragment key={id}>
            {(!previous || formatDay(previous.sentAt) !== day) && (
              <li className="my-3 text-center text-xs font-semibold text-ink-mute">{day}</li>
            )}
            <li
              className={cn(
                'max-w-[min(32rem,82%)] rounded-3xl px-4 py-2.5',
                isOwn
                  ? 'justify-self-end rounded-br-lg bg-violet text-white'
                  : 'justify-self-start rounded-bl-lg bg-surface-high',
                previous && previous.senderId !== senderId && 'mt-2',
              )}
            >
              <span className="sr-only">{isOwn ? 'You: ' : ''}</span>
              <span className="whitespace-pre-wrap wrap-anywhere">{text}</span>
              <time
                dateTime={sentAt}
                className={cn(
                  'mt-0.5 block text-right text-xs',
                  isOwn ? 'text-violet-soft' : 'text-ink-mute',
                )}
              >
                {formatTime(sentAt)}
              </time>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

interface MessageFormProps {
  onSend: (text: string) => Promise<void>;
  onType: () => void;
}

function MessageForm({ onSend, onType }: MessageFormProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const isEmpty = text.trim() === '';

  async function submit() {
    if (isEmpty || sending) return;
    setSending(true);
    setProblem(null);
    try {
      await onSend(text);
      // Keeps whatever was written in the meantime.
      setText((current) => (current.startsWith(text) ? current.slice(text.length) : current));
    } catch (error) {
      setProblem(toApiError(error).message);
    }
    setSending(false);
  }

  function handleKey(event: KeyboardEvent) {
    // Enter also confirms a word in Japanese and other input methods.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void submit();
  }

  return (
    <form
      className="border-t border-white/10 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {problem && (
        <p role="alert" className="px-2 pb-2 text-sm text-danger">
          {problem}
        </p>
      )}
      <div className="flex items-end gap-2">
        <textarea
          aria-label="Message"
          placeholder="Write a message"
          rows={1}
          maxLength={MAX_LENGTH}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (event.target.value.trim()) onType();
          }}
          onKeyDown={handleKey}
          className="field-sizing-content max-h-32 min-h-11 min-w-0 grow resize-none rounded-3xl border border-white/14 bg-night/60 px-4 py-2.5 placeholder:text-ink-mute"
        />
        <IconButton
          type="submit"
          icon="send"
          label="Send"
          aria-disabled={isEmpty || sending}
          className="bg-violet text-white hover:bg-violet-bright"
        />
      </div>
    </form>
  );
}
