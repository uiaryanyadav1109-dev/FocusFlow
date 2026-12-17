import { authService, getSupabasePublicConfig, isSupabaseConfigured } from './supabase';

/**
 * Zero-dependency Supabase Realtime WebSocket subscriber for user-scoped tables.
 * Uses Phoenix channel frames to listen for postgres_changes filtered by auth user ID.
 */
export function subscribeRealtimeSync(onRemoteChange: () => void): () => void {
  if (
    !isSupabaseConfigured ||
    typeof WebSocket === 'undefined' ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return () => {};
  }

  const session = authService.getSession();
  const { url, anonKey } = getSupabasePublicConfig();
  if (!session?.access_token || !session.user?.id || !url || !anonKey) {
    return () => {};
  }

  const wsUrl = `${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(anonKey)}&vsn=1.0.0`;
  const userId = session.user.id;
  let ws: WebSocket | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let refCounter = 1;
  let disposed = false;

  try {
    ws = new WebSocket(wsUrl);
  } catch {
    return () => {};
  }

  const sendFrame = (topic: string, event: string, payload: Record<string, unknown>) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ topic, event, payload, ref: String(refCounter++) }));
  };

  ws.onopen = () => {
    if (disposed) return;
    const tables = ['tasks', 'session_records', 'user_settings', 'user_workspace_snapshots'];
    sendFrame('realtime:focusflow-sync', 'phx_join', {
      config: {
        postgres_changes: tables.map((table) => ({
          event: '*',
          schema: 'public',
          table,
          filter: `user_id=eq.${userId}`,
        })),
      },
      access_token: session.access_token,
    });

    heartbeatTimer = setInterval(() => {
      sendFrame('phoenix', 'heartbeat', {});
    }, 25_000);
  };

  ws.onmessage = (evt) => {
    if (disposed || typeof evt.data !== 'string') return;
    try {
      const msg = JSON.parse(evt.data) as { event?: string };
      if (msg.event === 'postgres_changes') {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          onRemoteChange();
        }, 400);
      }
    } catch {
      /* ignore non-JSON frames */
    }
  };

  ws.onerror = () => {
    /* non-fatal: polling/visibility/online sync still works */
  };

  return () => {
    disposed = true;
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (debounceTimer) clearTimeout(debounceTimer);
    try {
      ws?.close();
    } catch {
      /* ignore close errors */
    }
  };
}
