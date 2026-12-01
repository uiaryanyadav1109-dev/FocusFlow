export interface ShortcutDefinition {
  id: string;
  label: string;
  category: 'Focus' | 'Navigation' | 'Capture & Tasks' | 'System';
  defaultCombo: string; // normalized e.g. 'ctrl+shift+space', 'alt+1', 'shift+/'
}

export const DEFAULT_SHORTCUTS: ShortcutDefinition[] = [
  { id: 'toggle-focus', label: 'Start / Pause Focus Session', category: 'Focus', defaultCombo: 'alt+s' },
  { id: 'complete-session', label: 'Complete Active Session', category: 'Focus', defaultCombo: 'alt+c' },
  { id: 'toggle-zen', label: 'Toggle Zen Mode / Focus View', category: 'Focus', defaultCombo: 'alt+z' },
  { id: 'recovery-mode', label: 'Open Focus Recovery Mode', category: 'Focus', defaultCombo: 'alt+r' },
  { id: 'quick-capture', label: 'Open Quick Capture', category: 'Capture & Tasks', defaultCombo: 'ctrl+shift+space' },
  { id: 'add-task', label: 'Go to Tasks & Add Task', category: 'Capture & Tasks', defaultCombo: 'alt+t' },
  { id: 'open-search', label: 'Search Tasks / Journal', category: 'Capture & Tasks', defaultCombo: 'alt+f' },
  { id: 'nav-dashboard', label: 'Open Dashboard', category: 'Navigation', defaultCombo: 'alt+1' },
  { id: 'nav-planner', label: 'Open Smart Daily Planner', category: 'Navigation', defaultCombo: 'alt+2' },
  { id: 'nav-analytics', label: 'Open Analytics & Heatmap', category: 'Navigation', defaultCombo: 'alt+3' },
  { id: 'nav-habits', label: 'Open Habit Tracker', category: 'Navigation', defaultCombo: 'alt+4' },
  { id: 'nav-journal', label: 'Open Focus Journal', category: 'Navigation', defaultCombo: 'alt+5' },
  { id: 'nav-settings', label: 'Open Settings', category: 'Navigation', defaultCombo: 'alt+,' },
  { id: 'shortcuts-help', label: 'Open Keyboard Shortcuts Help', category: 'System', defaultCombo: 'shift+/' },
];

export function normalizeKeyboardEvent(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('ctrl');
  if (e.altKey) parts.push('alt');
  if (e.shiftKey) parts.push('shift');

  let key = e.key.toLowerCase();
  if (e.code === 'Space') key = 'space';
  else if (key === '?') key = '/';

  if (!['control', 'meta', 'alt', 'shift'].includes(key)) {
    parts.push(key);
  }
  return parts.join('+');
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

export function getEffectiveShortcuts(
  overrides: Record<string, string>,
): (ShortcutDefinition & { combo: string })[] {
  return DEFAULT_SHORTCUTS.map((s) => ({
    ...s,
    combo: (overrides[s.id] || s.defaultCombo).toLowerCase(),
  }));
}

/**
 * Returns a map of combo -> array of conflicting shortcut IDs (length > 1).
 */
export function detectShortcutConflicts(
  shortcuts: { id: string; combo: string }[],
): Map<string, string[]> {
  const byCombo = new Map<string, string[]>();
  for (const s of shortcuts) {
    const norm = s.combo.trim().toLowerCase();
    if (!norm) continue;
    const list = byCombo.get(norm) || [];
    list.push(s.id);
    byCombo.set(norm, list);
  }
  const conflicts = new Map<string, string[]>();
  for (const [combo, ids] of byCombo.entries()) {
    if (ids.length > 1) conflicts.set(combo, ids);
  }
  return conflicts;
}

export function formatComboForPlatform(combo: string, isMac = false): string {
  return combo
    .split('+')
    .map((part) => {
      if (part === 'ctrl') return isMac ? 'Cmd' : 'Ctrl';
      if (part === 'alt') return isMac ? 'Option' : 'Alt';
      if (part === 'shift') return 'Shift';
      if (part === 'space') return 'Space';
      return part.toUpperCase();
    })
    .join(' + ');
}
