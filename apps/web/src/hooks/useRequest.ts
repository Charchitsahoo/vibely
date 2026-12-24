import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { type ApiError, toApiError } from '../services/api';
import { useAuth } from './useAuth';

interface RequestState<T> {
  key: string | null;
  data?: T;
  error?: ApiError;
}

interface RequestOptions {
  /** Milliseconds to wait for the key to stop changing. */
  delay?: number;
}

/**
 * Loads data from the API, and again whenever the key changes. No key means that there is
 * nothing to load. The previous data stays available until the new data arrives.
 */
export function useRequest<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  { delay = 0 }: RequestOptions = {},
) {
  const { authorize } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RequestState<T>>({ key: null });
  const currentKey = key === null ? null : `${attempt} ${key}`;
  const loadCurrent = useEffectEvent((signal: AbortSignal) => authorize(load(signal)));

  useEffect(() => {
    if (currentKey === null) return;

    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(() => {
      loadCurrent(signal).then(
        (data) => {
          if (!signal.aborted) setState({ key: currentKey, data });
        },
        (error: unknown) => {
          if (signal.aborted) return;
          setState(({ data }) => ({ key: currentKey, data, error: toApiError(error) }));
        },
      );
    }, delay);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [currentKey, delay]);

  const loading = currentKey !== null && state.key !== currentKey;
  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  return { data: state.data, error: loading ? undefined : state.error, loading, reload };
}
