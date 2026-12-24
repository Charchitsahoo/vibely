import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { type ApiError, toApiError } from '../services/api';
import { fetchMessages, markChatRead, sendMessage } from '../services/social';
import type { Message } from '../types/social';
import { useAuth } from './useAuth';
import { usePageVisible } from './usePageVisible';
import { useSocket, useSocketEvent } from './useSocket';

const TYPING_VISIBLE_MS = 3_500;
const TYPING_INTERVAL_MS = 2_000;

/** Every message once, in the order of the server. */
function merge(current: readonly Message[], added: readonly Message[]): Message[] {
  const messages = new Map([...current, ...added].map((message) => [message.id, message]));
  return [...messages.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** The messages with one friend, including the ones that arrive while it is open. */
export function useConversation(friendId: string) {
  const { authorize } = useAuth();
  const { socket, reconnections } = useSocket();
  const pageVisible = usePageVisible();
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'loading' | 'loading-older' | 'ready'>('loading');
  const [error, setError] = useState<ApiError>();
  const [attempt, setAttempt] = useState(0);
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef<number>(undefined);
  const lastTypingAt = useRef(0);

  const loadLatest = useEffectEvent((signal: AbortSignal) =>
    authorize(fetchMessages(friendId, undefined, signal)),
  );
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadLatest(signal).then(
      (page) => {
        if (signal.aborted) return;
        // A longer break leaves a gap, so everything starts again with the latest page.
        setMessages(page.messages);
        setHasMore(page.hasMore);
        setError(undefined);
        setStatus('ready');
      },
      (reason: unknown) => {
        if (signal.aborted) return;
        setError(toApiError(reason));
        setStatus('ready');
      },
    );
    return () => controller.abort();
  }, [friendId, reconnections, attempt]);

  useEffect(() => () => window.clearTimeout(typingTimer.current), []);

  useSocketEvent('message:new', ({ message }) => {
    if (message.senderId !== friendId && message.recipientId !== friendId) return;
    setMessages((current) => merge(current, [message]));
    if (message.senderId === friendId) setTyping(false);
  });
  useSocketEvent('chat:typing', ({ id }) => {
    if (id !== friendId) return;
    setTyping(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setTyping(false), TYPING_VISIBLE_MS);
  });

  // Messages only count as read while the page is in front.
  const lastReceivedId = messages.findLast(({ senderId }) => senderId === friendId)?.id;
  useEffect(() => {
    if (!pageVisible || !lastReceivedId) return;
    // Without a connection they simply stay unread.
    markChatRead(friendId).catch(() => undefined);
  }, [friendId, pageVisible, lastReceivedId]);

  return {
    messages,
    hasMore,
    status,
    error,
    typing,

    retry() {
      setStatus('loading');
      setAttempt((count) => count + 1);
    },

    async loadOlder() {
      setStatus('loading-older');
      try {
        const page = await authorize(fetchMessages(friendId, messages[0]?.id));
        setMessages((current) => merge(page.messages, current));
        setHasMore(page.hasMore);
        setError(undefined);
      } catch (reason) {
        setError(toApiError(reason));
      }
      setStatus('ready');
    },

    async send(text: string) {
      const message = await authorize(sendMessage(friendId, text));
      setMessages((current) => merge(current, [message]));
      lastTypingAt.current = 0;
    },

    /** Lets the friend know that a message is on its way. */
    announceTyping() {
      if (!socket.connected || Date.now() - lastTypingAt.current < TYPING_INTERVAL_MS) return;
      lastTypingAt.current = Date.now();
      socket.emit('chat:typing', { to: friendId });
    },
  };
}
