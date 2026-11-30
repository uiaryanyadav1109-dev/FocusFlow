import { useEffect, useState } from 'react';
import { repo } from '../services/repository';
import type { Session, SessionRecord, Settings } from '../types';

export interface FocusState {
  session: Session | null;
  history: SessionRecord[];
  settings: Settings;
}

export function useFocus(): FocusState | null {
  const [state, setState] = useState<FocusState | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const [session, history, settings] = await Promise.all([
        repo.getSession(),
        repo.getHistory(),
        repo.getSettings(),
      ]);
      if (alive) setState({ session, history, settings });
    };
    void load();
    const unsub = repo.subscribe(() => void load());
    return () => {
      alive = false;
      unsub();
    };
  }, []);
  return state;
}
