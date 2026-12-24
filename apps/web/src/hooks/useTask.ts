import { useState } from 'react';
import { toApiError } from '../services/api';
import { useAuth } from './useAuth';

/** Runs one request at a time, and keeps the reason when it does not work. */
export function useTask() {
  const { authorize } = useAuth();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(request: () => Promise<unknown>): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setProblem(null);
    try {
      await authorize(request());
      return true;
    } catch (error) {
      setProblem(toApiError(error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, problem, run };
}
