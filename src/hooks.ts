import { useEffect, useState } from 'react';
import { repo } from './shared/repository';
import type { Session, SessionRecord, Settings } from './shared/types';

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

export function useNow(running: boolean): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  return now;
}
