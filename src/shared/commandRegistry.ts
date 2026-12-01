export interface PaletteCommand {
  id: string;
  label: string;
  description: string;
  category: 'Quick Action' | 'Navigation';
  shortcutHint?: string;
}

export const COMMAND_REGISTRY: PaletteCommand[] = [
  { id: 'action-start-focus', label: 'Start Focus Session', description: 'Begin a new focus sprint immediately', category: 'Quick Action', shortcutHint: 'Alt+S' },
  { id: 'action-toggle-focus', label: 'Pause / Resume Focus', description: 'Toggle the currently running timer', category: 'Quick Action', shortcutHint: 'Alt+S' },
  { id: 'action-complete-session', label: 'Complete Active Session', description: 'Finish and record the current session', category: 'Quick Action', shortcutHint: 'Alt+C' },
  { id: 'action-quick-capture', label: 'Quick Capture', description: 'Capture a task, idea, note, or distraction', category: 'Quick Action', shortcutHint: 'Ctrl+Shift+Space' },
  { id: 'action-add-task', label: 'Add Task', description: 'Jump to Tasks to create a new objective', category: 'Quick Action', shortcutHint: 'Alt+T' },
  { id: 'action-toggle-theme', label: 'Toggle Light / Dark Theme', description: 'Switch between warm light and dark charcoal themes', category: 'Quick Action' },
  { id: 'action-zen-mode', label: 'Toggle Zen Mode / Focus View', description: 'Open distraction-free focus timer view', category: 'Quick Action', shortcutHint: 'Alt+Z' },
  { id: 'action-recovery-mode', label: 'Start Recovery Mode', description: 'Open calm focus recovery if distracted', category: 'Quick Action', shortcutHint: 'Alt+R' },
  { id: 'action-shortcuts', label: 'Open Keyboard Shortcuts', description: 'View and customize key bindings', category: 'Quick Action', shortcutHint: '?' },
  { id: 'action-restart-onboarding', label: 'Restart Onboarding Guide', description: 'Re-open the 7-step setup wizard', category: 'Quick Action' },
  { id: 'nav-overview', label: 'Open Dashboard', description: 'Main workspace overview', category: 'Navigation', shortcutHint: 'Alt+1' },
  { id: 'nav-planning', label: 'Open Smart Daily Planner', description: 'Prioritize and schedule today', category: 'Navigation', shortcutHint: 'Alt+2' },
  { id: 'nav-calendar', label: 'Open Time Blocking Calendar', description: 'Schedule focus blocks on day/week grid', category: 'Navigation' },
  { id: 'nav-analytics', label: 'Open Analytics & Heatmap', description: 'View trends and consistency map', category: 'Navigation', shortcutHint: 'Alt+3' },
  { id: 'nav-habits', label: 'Open Habit Tracker', description: 'Check in on daily & weekly habits', category: 'Navigation', shortcutHint: 'Alt+4' },
  { id: 'nav-journal', label: 'Open Focus Journal', description: 'Write private session reflections', category: 'Navigation', shortcutHint: 'Alt+5' },
  { id: 'nav-projects', label: 'Open Projects & Workspaces', description: 'Manage initiatives and milestones', category: 'Navigation' },
  { id: 'nav-rituals', label: 'Open Focus Rituals', description: 'Launch preset or custom routines', category: 'Navigation' },
  { id: 'nav-rules', label: 'Open Website Blocker Settings', description: 'Configure distraction shielding rules', category: 'Navigation' },
  { id: 'nav-help', label: 'Open Help Center & Feedback', description: 'Guides, FAQ, and support form', category: 'Navigation' },
  { id: 'nav-settings', label: 'Open Settings & Account', description: 'Preferences, account, and backups', category: 'Navigation', shortcutHint: 'Alt+,' },
];

export function fuzzyScore(text: string, query: string): number {
  const t = text.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  if (t.includes(q)) return 100 - t.indexOf(q);

  let qi = 0;
  let score = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti += 1) {
    if (t[ti] === q[qi]) {
      score += 2;
      qi += 1;
    }
  }
  return qi === q.length ? score : 0;
}

export function filterAvailableCommands(
  commands: PaletteCommand[],
  hasActiveSession?: boolean,
): PaletteCommand[] {
  if (hasActiveSession === undefined) return commands;
  return commands.filter((cmd) => {
    if (hasActiveSession && cmd.id === 'action-start-focus') return false;
    if (
      !hasActiveSession &&
      (cmd.id === 'action-toggle-focus' || cmd.id === 'action-complete-session')
    ) {
      return false;
    }
    return true;
  });
}

export function searchCommands(query: string, hasActiveSession?: boolean): PaletteCommand[] {
  const available = filterAvailableCommands(COMMAND_REGISTRY, hasActiveSession);
  if (!query.trim()) return available.slice(0, 8);
  return available
    .map((cmd) => ({
      cmd,
      score: fuzzyScore(`${cmd.label} ${cmd.description}`, query),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.cmd);
}
