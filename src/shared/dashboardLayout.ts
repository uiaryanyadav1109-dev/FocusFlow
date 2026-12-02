import { safeJsonParse, safeStorageSetItem } from '../services/storage';
import { persistenceManager } from '../services/persistenceManager';

export const LAYOUT_SCHEMA_VERSION = 1;
export const DASHBOARD_WIDGETS_KEY = 'focusflow_dashboard_widgets';

export type OverviewWidgetId =
  | 'hero'
  | 'kpis'
  | 'motivation'
  | 'habits'
  | 'tasks'
  | 'analytics'
  | 'insights';

export type LayoutPresetId = 'default' | 'focus' | 'productivity' | 'minimal' | 'custom';
export type WidgetSize = 'compact' | 'standard' | 'expanded';

export interface WidgetMeta {
  id: OverviewWidgetId;
  label: string;
  description: string;
}

export const WIDGET_REGISTRY: WidgetMeta[] = [
  {
    id: 'hero',
    label: 'Focus Timer',
    description: 'Primary countdown, active session status, and quick-start presets.',
  },
  {
    id: 'kpis',
    label: 'Daily Statistics & Goal',
    description: 'Focus today, sessions, tasks done, remaining tasks, streak, and daily goal.',
  },
  {
    id: 'motivation',
    label: 'Motivational Quote',
    description: 'Daily Quote of the Day with bookmark, copy, and progress encouragement.',
  },
  {
    id: 'habits',
    label: 'Habit Check-ins',
    description: 'One-click daily habit check-ins and completion counter.',
  },
  {
    id: 'tasks',
    label: "Today's Tasks & Schedule",
    description: 'Action items, time blocks, daily intention, and focus environment.',
  },
  {
    id: 'analytics',
    label: 'Weekly Chart & Rank',
    description: 'Last 7 days focus chart, level progress, and next achievement.',
  },
  {
    id: 'insights',
    label: 'Insights & Recent Activity',
    description: 'Productivity insights and your chronological activity feed.',
  },
];

export const ALL_WIDGET_IDS: OverviewWidgetId[] = WIDGET_REGISTRY.map((w) => w.id);

export interface DashboardLayoutConfig {
  version: number;
  preset: LayoutPresetId;
  compact: boolean;
  order: OverviewWidgetId[];
  visible: Record<OverviewWidgetId, boolean>;
  sizes: Record<OverviewWidgetId, WidgetSize>;
}

const DEFAULT_SIZES: Record<OverviewWidgetId, WidgetSize> = {
  hero: 'standard',
  kpis: 'standard',
  motivation: 'standard',
  habits: 'standard',
  tasks: 'standard',
  analytics: 'standard',
  insights: 'standard',
};

export const LAYOUT_PRESETS: Record<
  Exclude<LayoutPresetId, 'custom'>,
  { label: string; description: string; config: DashboardLayoutConfig }
> = {
  default: {
    label: 'Default',
    description: 'Balanced FocusFlow workspace with all sections enabled.',
    config: {
      version: LAYOUT_SCHEMA_VERSION,
      preset: 'default',
      compact: false,
      order: ['hero', 'kpis', 'motivation', 'habits', 'tasks', 'analytics', 'insights'],
      visible: {
        hero: true,
        kpis: true,
        motivation: true,
        habits: true,
        tasks: true,
        analytics: true,
        insights: true,
      },
      sizes: { ...DEFAULT_SIZES },
    },
  },
  focus: {
    label: 'Focus Mode',
    description: 'Prioritizes the timer, tasks, and calm motivation without chart clutter.',
    config: {
      version: LAYOUT_SCHEMA_VERSION,
      preset: 'focus',
      compact: false,
      order: ['hero', 'tasks', 'motivation', 'kpis', 'habits', 'analytics', 'insights'],
      visible: {
        hero: true,
        tasks: true,
        motivation: true,
        kpis: false,
        habits: false,
        analytics: false,
        insights: false,
      },
      sizes: { ...DEFAULT_SIZES, hero: 'expanded' },
    },
  },
  productivity: {
    label: 'Productivity',
    description: 'Prioritizes tasks, KPIs, weekly analytics, and habits.',
    config: {
      version: LAYOUT_SCHEMA_VERSION,
      preset: 'productivity',
      compact: true,
      order: ['tasks', 'kpis', 'analytics', 'hero', 'habits', 'insights', 'motivation'],
      visible: {
        tasks: true,
        kpis: true,
        analytics: true,
        hero: true,
        habits: true,
        insights: true,
        motivation: false,
      },
      sizes: { ...DEFAULT_SIZES, tasks: 'expanded' },
    },
  },
  minimal: {
    label: 'Minimal',
    description: 'Shows only the Focus Timer, Today KPIs, and Action Items.',
    config: {
      version: LAYOUT_SCHEMA_VERSION,
      preset: 'minimal',
      compact: true,
      order: ['hero', 'tasks', 'kpis', 'habits', 'motivation', 'analytics', 'insights'],
      visible: {
        hero: true,
        tasks: true,
        kpis: true,
        habits: false,
        motivation: false,
        analytics: false,
        insights: false,
      },
      sizes: { ...DEFAULT_SIZES },
    },
  },
};

export function cloneLayoutConfig(config: DashboardLayoutConfig): DashboardLayoutConfig {
  return {
    version: config.version,
    preset: config.preset,
    compact: config.compact,
    order: [...config.order],
    visible: { ...config.visible },
    sizes: { ...config.sizes },
  };
}

export function applyLayoutPreset(presetId: Exclude<LayoutPresetId, 'custom'>): DashboardLayoutConfig {
  return cloneLayoutConfig(LAYOUT_PRESETS[presetId].config);
}

export function reorderWidgets(
  order: OverviewWidgetId[],
  fromIndex: number,
  toIndex: number,
): OverviewWidgetId[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= order.length ||
    toIndex >= order.length ||
    fromIndex === toIndex
  ) {
    return [...order];
  }
  const next = [...order];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function normalizeLayoutConfig(raw: unknown): DashboardLayoutConfig {
  const fallback = cloneLayoutConfig(LAYOUT_PRESETS.default.config);
  if (!raw || typeof raw !== 'object') return fallback;

  const parsed = raw as Partial<DashboardLayoutConfig>;
  const rawOrder = Array.isArray(parsed.order) ? parsed.order : [];
  const dedupedOrder: OverviewWidgetId[] = [];
  for (const id of rawOrder) {
    if (ALL_WIDGET_IDS.includes(id) && !dedupedOrder.includes(id)) {
      dedupedOrder.push(id);
    }
  }
  for (const id of ALL_WIDGET_IDS) {
    if (!dedupedOrder.includes(id)) dedupedOrder.push(id);
  }

  const visible = { ...fallback.visible };
  const sizes = { ...fallback.sizes };
  for (const id of ALL_WIDGET_IDS) {
    if (parsed.visible && typeof parsed.visible[id] === 'boolean') {
      visible[id] = parsed.visible[id];
    }
    const sz = parsed.sizes?.[id];
    if (sz === 'compact' || sz === 'standard' || sz === 'expanded') {
      sizes[id] = sz;
    }
  }

  const preset: LayoutPresetId =
    parsed.preset === 'default' ||
    parsed.preset === 'focus' ||
    parsed.preset === 'productivity' ||
    parsed.preset === 'minimal' ||
    parsed.preset === 'custom'
      ? parsed.preset
      : 'custom';

  return {
    version: LAYOUT_SCHEMA_VERSION,
    preset,
    compact: Boolean(parsed.compact),
    order: dedupedOrder,
    visible,
    sizes,
  };
}

export function loadDashboardLayout(): DashboardLayoutConfig {
  if (typeof localStorage === 'undefined') {
    return cloneLayoutConfig(LAYOUT_PRESETS.default.config);
  }
  const parsed = safeJsonParse<unknown>(
    localStorage.getItem(DASHBOARD_WIDGETS_KEY),
    null,
    DASHBOARD_WIDGETS_KEY,
  );
  return normalizeLayoutConfig(parsed);
}

export function saveDashboardLayout(
  config: DashboardLayoutConfig,
  options: { silent?: boolean } = {},
): boolean {
  const normalized = normalizeLayoutConfig({ ...config, version: LAYOUT_SCHEMA_VERSION });
  const ok = safeStorageSetItem(DASHBOARD_WIDGETS_KEY, JSON.stringify(normalized));
  if (ok && !options.silent) {
    persistenceManager.notifySyncPreferenceSaved({ critical: false });
  }
  if (ok && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('focusflow:layout-updated', { detail: normalized }));
  }
  return ok;
}
