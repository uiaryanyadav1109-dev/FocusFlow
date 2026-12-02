import { useCallback, useEffect, useState } from 'react';
import { repo } from './shared/repository';
import type { Session, SessionRecord, Settings } from './shared/types';

export interface FocusState {
  session: Session | null;
  history: SessionRecord[];
  settings: Settings;
}

export function useFocusWorkspace(): {
  state: FocusState | null;
  error: string | null;
  retry: () => void;
} {
  const [state, setState] = useState<FocusState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [session, history, settings] = await Promise.all([
          repo.getSession(),
          repo.getHistory(),
          repo.getSettings(),
        ]);
        if (alive) {
          setError(null);
          setState({ session, history, settings });
        }
      } catch (err) {
        if (alive) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load your local workspace data. Please retry.',
          );
        }
      }
    };
    void load();
    const unsub = repo.subscribe(() => void load());
    return () => {
      alive = false;
      unsub();
    };
  }, [attempt]);

  return { state, error, retry };
}

export function useFocus(): FocusState | null {
  const { state } = useFocusWorkspace();
  return state;
}

export { useNow } from './hooks/useNow';
