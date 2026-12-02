import { repo } from './repository';
import type { Rule, Sensitivity, SessionRecord, TaskItem } from '../types';

const EXTENSION_ID_KEY = 'focusflow_extension_id';

export interface ExtensionConnectionStatus {
  connected: boolean;
  mode: 'internal' | 'external' | 'none';
  version: string | null;
  extensionId: string | null;
  error?: string;
}

export function getSavedExtensionId(): string {
  if (typeof localStorage === 'undefined') return '';
  try {
    return localStorage.getItem(EXTENSION_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function saveExtensionId(id: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const trimmed = id.trim();
    if (trimmed) {
      localStorage.setItem(EXTENSION_ID_KEY, trimmed);
    } else {
      localStorage.removeItem(EXTENSION_ID_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function isRunningInsideExtension(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);
}

export async function checkExtensionConnection(
  explicitId?: string,
): Promise<ExtensionConnectionStatus> {
  if (isRunningInsideExtension()) {
    const version =
      typeof chrome.runtime.getManifest === 'function'
        ? chrome.runtime.getManifest()?.version ?? '1.0.0'
        : '1.0.0';
    return {
      connected: true,
      mode: 'internal',
      version,
      extensionId: chrome.runtime.id ?? null,
    };
  }

  const extId = (explicitId ?? getSavedExtensionId()).trim();
  if (!extId) {
    return {
      connected: false,
      mode: 'none',
      version: null,
      extensionId: null,
      error: 'No FocusFlow Extension ID paired.',
    };
  }

  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return {
      connected: false,
      mode: 'none',
      version: null,
      extensionId: extId,
      error: 'Chrome extension messaging API is unavailable in this browser.',
    };
  }

  try {
    const reply = (await chrome.runtime.sendMessage(extId, { type: 'PING' })) as
      | { ok?: boolean; version?: string; paired?: boolean }
      | undefined;
    if (reply?.ok && reply.paired) {
      return {
        connected: true,
        mode: 'external',
        version: reply.version ?? '1.0.0',
        extensionId: extId,
      };
    }
    return {
      connected: false,
      mode: 'none',
      version: null,
      extensionId: extId,
      error: 'Extension did not confirm pairing.',
    };
  } catch (err) {
    return {
      connected: false,
      mode: 'none',
      version: null,
      extensionId: extId,
      error:
        err instanceof Error
          ? err.message
          : 'Could not reach FocusFlow extension. Verify the Extension ID.',
    };
  }
}

export async function pushWebsiteStateToExtension(): Promise<{
  ok: boolean;
  syncedAt?: number;
  error?: string;
}> {
  if (isRunningInsideExtension()) {
    return { ok: true, syncedAt: Date.now() };
  }
  const extId = getSavedExtensionId().trim();
  if (!extId || typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return { ok: false, error: 'Extension not paired or messaging unavailable.' };
  }
  try {
    const [tasks, settings] = await Promise.all([repo.getTasks(), repo.getSettings()]);
    const res = (await chrome.runtime.sendMessage(extId, {
      type: 'PUSH_SYNC_STATE',
      tasks,
      rules: settings.rules,
      masterBlockingEnabled: settings.masterBlockingEnabled,
      defaultSensitivity: settings.defaultSensitivity,
    })) as { ok?: boolean; syncedAt?: number; error?: string } | undefined;

    if (res?.ok) {
      return { ok: true, syncedAt: res.syncedAt ?? Date.now() };
    }
    return { ok: false, error: res?.error || 'Sync rejected by extension.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to push state to extension.',
    };
  }
}

export async function pullExtensionStateToWebsite(): Promise<{
  ok: boolean;
  syncedAt?: number;
  error?: string;
}> {
  if (isRunningInsideExtension()) {
    return { ok: true, syncedAt: Date.now() };
  }
  const extId = getSavedExtensionId().trim();
  if (!extId || typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return { ok: false, error: 'Extension not paired or messaging unavailable.' };
  }
  try {
    const res = (await chrome.runtime.sendMessage(extId, {
      type: 'GET_SYNC_STATE',
    })) as
      | {
          ok?: boolean;
          error?: string;
          data?: {
            tasks?: TaskItem[];
            history?: SessionRecord[];
            settings?: {
              rules?: Rule[];
              masterBlockingEnabled?: boolean;
              defaultSensitivity?: Sensitivity;
            };
            syncedAt?: number;
          };
        }
      | undefined;

    if (!res?.ok || !res.data) {
      return { ok: false, error: res?.error || 'Failed to pull state from extension.' };
    }

    if (Array.isArray(res.data.tasks)) {
      const localTasks = await repo.getTasks();
      const map = new Map<string, TaskItem>();
      for (const t of localTasks) map.set(t.id, t);
      for (const t of res.data.tasks) map.set(t.id, t);
      await repo.saveTasks(Array.from(map.values()));
    }
    if (Array.isArray(res.data.history) && res.data.history.length > 0) {
      await repo.importHistory(res.data.history);
    }
    if (res.data.settings) {
      const curr = await repo.getSettings();
      await repo.saveSettings({
        ...curr,
        rules: res.data.settings.rules ?? curr.rules,
        masterBlockingEnabled:
          res.data.settings.masterBlockingEnabled ?? curr.masterBlockingEnabled,
        defaultSensitivity: res.data.settings.defaultSensitivity ?? curr.defaultSensitivity,
      });
    }
    return { ok: true, syncedAt: res.data.syncedAt ?? Date.now() };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to pull state from extension.',
    };
  }
}
