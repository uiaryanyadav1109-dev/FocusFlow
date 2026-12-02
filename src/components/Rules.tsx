import { useState } from 'react';
import {
  Shield,
  ShieldOff,
  Plus,
  Trash2,
  Search,
  Check,
  AlertCircle,
  Edit2,
  PackagePlus,
  Unlock,
} from 'lucide-react';
import { normalizeDomain, isValidDomain, PRESET_PACKS } from '../shared/domains';
import { repo } from '../shared/repository';
import { send } from '../shared/client';
import { CATEGORIES, type Category, type Rule, type Settings, type BlockingAction } from '../types';
import { Button, Card, Chip, Toggle, cx } from './ui';

interface RulesProps {
  settings: Settings;
  sessionActive?: boolean;
}

export function Rules({ settings, sessionActive = false }: RulesProps) {
  const [domainInput, setDomainInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<Category>('Custom');
  const [actionInput, setActionInput] = useState<BlockingAction>('nudge');
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [error, setError] = useState('');
  const [editingDomain, setEditingDomain] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState<Category>('Custom');
  const [editAction, setEditAction] = useState<BlockingAction>('nudge');

  const masterEnabled = settings.masterBlockingEnabled !== false;
  const isEmergencyOverride = (settings.emergencyOverrideUntil ?? 0) > Date.now();
  const overrideMinutesLeft = Math.max(0, Math.ceil(((settings.emergencyOverrideUntil ?? 0) - Date.now()) / 60_000));

  const saveSettings = (updated: Partial<Settings>) => {
    void repo.saveSettings({ ...settings, ...updated });
  };

  const setRules = (rules: Rule[]) => {
    saveSettings({ rules });
  };

  // Add rule with strict validation & duplicate detection
  const handleAdd = () => {
    const raw = domainInput.trim();
    if (!raw) {
      setError('Please enter a website domain.');
      return;
    }
    const normalized = normalizeDomain(raw);
    if (!normalized || !isValidDomain(normalized)) {
      setError('Invalid domain format. Try entering "example.com" or a complete URL.');
      return;
    }
    if (settings.rules.some((r) => r.domain === normalized)) {
      setError(`"${normalized}" is already on your blocklist.`);
      return;
    }

    setError('');
    setDomainInput('');
    const newRule: Rule = {
      domain: normalized,
      category: categoryInput,
      enabled: true,
      action: actionInput,
    };
    setRules([...settings.rules, newRule]);
  };

  // Toggle individual rule
  const handleToggleRule = (domain: string) => {
    const updated = settings.rules.map((r) => (r.domain === domain ? { ...r, enabled: !r.enabled } : r));
    setRules(updated);
  };

  // Delete rule
  const handleDeleteRule = (domain: string) => {
    const updated = settings.rules.filter((r) => r.domain !== domain);
    setRules(updated);
  };

  // Edit rule
  const handleStartEdit = (r: Rule) => {
    setEditingDomain(r.domain);
    setEditCategory(r.category);
    setEditAction(r.action ?? 'nudge');
  };

  const handleSaveEdit = (domain: string) => {
    const updated = settings.rules.map((r) =>
      r.domain === domain ? { ...r, category: editCategory, action: editAction } : r,
    );
    setRules(updated);
    setEditingDomain(null);
  };

  // Preset packs applicator
  const handleApplyPreset = (pack: (typeof PRESET_PACKS)[number]) => {
    const existing = new Set(settings.rules.map((r) => r.domain));
    const toAdd: Rule[] = pack.domains
      .filter((d) => !existing.has(d))
      .map((d) => ({ domain: d, category: pack.category, enabled: true, action: 'nudge' }));
    if (toAdd.length === 0) {
      setError(`All domains in "${pack.name}" are already added.`);
      setTimeout(() => setError(''), 3000);
      return;
    }
    setError('');
    setRules([...settings.rules, ...toAdd]);
  };

  // Filtered rules
  const filteredRules = settings.rules.filter((r) => {
    const matchesQuery = r.domain.toLowerCase().includes(filterQuery.toLowerCase());
    const matchesCat = selectedCategory === 'All' || r.category === selectedCategory;
    return matchesQuery && matchesCat;
  });

  const activeCount = settings.rules.filter((r) => r.enabled).length;
  const disabledCount = settings.rules.filter((r) => !r.enabled).length;

  return (
    <div className="space-y-6 text-ink-100 animate-fade-in">
      {/* 1. Header & Master Status Banner */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={cx(
                'flex h-12 w-12 items-center justify-center rounded-2xl border',
                !masterEnabled
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                  : isEmergencyOverride
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                  : 'border-focus/30 bg-focus/10 text-focus',
              )}
            >
              {!masterEnabled ? <ShieldOff size={24} /> : isEmergencyOverride ? <Unlock size={24} /> : <Shield size={24} />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl text-ink-100">Distraction Control Center</h2>
                <span
                  className={cx(
                    'rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                    !masterEnabled
                      ? 'bg-rose-500/20 text-rose-300'
                      : isEmergencyOverride
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-focus/20 text-focus',
                  )}
                >
                  {!masterEnabled ? 'Paused' : isEmergencyOverride ? `Override (${overrideMinutesLeft}m)` : 'Active'}
                </span>
              </div>
              <p className="text-xs text-ink-400">
                {!masterEnabled
                  ? 'Website distraction shielding is currently paused across all domains.'
                  : isEmergencyOverride
                  ? `Emergency override is temporarily disabling intervention nudges for ${overrideMinutesLeft} more minutes.`
                  : sessionActive
                  ? `${activeCount} domains are actively shielded right now under your ongoing focus session.`
                  : `${activeCount} domains configured to shield your attention whenever a focus session begins.`}
              </p>
            </div>
          </div>

          {/* Master Toggle & Emergency Override Button */}
          <div className="flex items-center gap-3 self-end sm:self-auto">
            {isEmergencyOverride ? (
              <Button
                variant="amber"
                className="text-xs px-3 py-1.5"
                onClick={() => void send({ type: 'CLEAR_EMERGENCY_OVERRIDE' })}
              >
                Clear Override
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="text-xs px-3 py-1.5 text-ink-400 hover:text-amber-400"
                onClick={() => void send({ type: 'SET_EMERGENCY_OVERRIDE', minutes: 15 })}
                title="Pause all blocking for 15 minutes in case of emergency"
              >
                15m Emergency Pause
              </Button>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-850 px-3 py-2">
              <span className="text-xs font-medium text-ink-300">Master Shield</span>
              <Toggle
                checked={masterEnabled}
                onChange={(enabled) => void send({ type: 'TOGGLE_MASTER_BLOCKING', enabled })}
                label="Master Shield Toggle"
              />
            </div>
          </div>
        </div>

        {/* Quick KPI stats bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-ink-800 text-center text-xs">
          <div className="rounded-lg bg-ink-900/60 p-2">
            <span className="text-ink-400 block text-[10px] uppercase">Active Rules</span>
            <span className="font-semibold text-focus text-sm">{activeCount}</span>
          </div>
          <div className="rounded-lg bg-ink-900/60 p-2">
            <span className="text-ink-400 block text-[10px] uppercase">Paused Rules</span>
            <span className="font-semibold text-ink-300 text-sm">{disabledCount}</span>
          </div>
          <div className="rounded-lg bg-ink-900/60 p-2">
            <span className="text-ink-400 block text-[10px] uppercase">Default Action</span>
            <span className="font-semibold text-ink-100 text-sm">Gentle Nudge</span>
          </div>
          <div className="rounded-lg bg-ink-900/60 p-2">
            <span className="text-ink-400 block text-[10px] uppercase">Exception Window</span>
            <span className="font-semibold text-ink-100 text-sm">{settings.whitelistMinutes} minutes</span>
          </div>
        </div>
      </Card>

      {/* 2. Add New Website Rule */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-ink-100">Add Distraction Website</h3>
        <p className="text-xs text-ink-400">
          Enter a domain or complete URL (e.g. &ldquo;youtube.com&rdquo;, &ldquo;reddit.com&rdquo;). We normalize and guard all subdomains automatically.
        </p>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => {
              setDomainInput(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="e.g. twitter.com or https://news.ycombinator.com"
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-xs text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
          />

          <select
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value as Category)}
            className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-200 focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value as BlockingAction)}
            className="rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-ink-200 focus:outline-none"
          >
            <option value="nudge">Intervention Nudge</option>
            <option value="block">Restricted Shield</option>
          </select>

          <Button variant="primary" onClick={handleAdd} className="px-4 py-2 text-xs">
            <Plus size={14} /> Add Website
          </Button>
        </div>

        {error && (
          <div className="flex items-center gap-1.5 text-xs text-rose-400 pt-1">
            <AlertCircle size={13} /> {error}
          </div>
        )}
      </Card>

      {/* 3. Preset Packs Bar */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PackagePlus size={16} className="text-focus" />
            <h3 className="text-sm font-semibold text-ink-100">Quick-Add Preset Packs</h3>
          </div>
          <span className="text-xs text-ink-400">Curated distractor lists</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {PRESET_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => handleApplyPreset(pack)}
              className="rounded-xl border border-ink-800 bg-ink-900/60 p-3 text-left hover:border-focus/40 hover:bg-ink-800/80 transition-all group"
            >
              <div className="font-semibold text-xs text-ink-200 group-hover:text-focus">{pack.name}</div>
              <div className="mt-1 text-[11px] text-ink-400 line-clamp-2">{pack.description}</div>
              <div className="mt-2 text-[10px] text-focus font-medium flex items-center gap-1">
                <Plus size={11} /> Add {pack.domains.length} domains
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* 4. Rule List, Category Filters & Search */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-2.5 text-ink-400" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search websites..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background-secondary)] pl-9 pr-3 py-1.5 text-xs text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
            />
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {['All', ...CATEGORIES].map((cat) => (
              <Chip
                key={cat}
                active={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Chip>
            ))}
          </div>
        </div>

        {/* Rules Table / Cards */}
        <div className="space-y-2">
          {filteredRules.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-400">
              No rules found matching your filter criteria.
            </div>
          ) : (
            filteredRules.map((rule) => {
              const isEditing = editingDomain === rule.domain;
              return (
                <div
                  key={rule.domain}
                  className={cx(
                    'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border p-3 text-xs transition-colors',
                    rule.enabled
                      ? 'border-ink-800 bg-ink-900/70 hover:border-ink-700'
                      : 'border-ink-800/60 bg-ink-950/30 text-ink-400',
                  )}
                >
                  {/* Left: Domain & Meta */}
                  <div className="flex items-center gap-3 min-w-0">
                    <Toggle
                      checked={rule.enabled}
                      onChange={() => handleToggleRule(rule.domain)}
                      label={`Toggle ${rule.domain}`}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={cx('font-medium', rule.enabled ? 'text-ink-100' : 'text-ink-400')}>
                          {rule.domain}
                        </span>
                        <span className="rounded-full bg-ink-800 px-2 py-0.5 text-[10px] text-ink-400">
                          {rule.category}
                        </span>
                        <span
                          className={cx(
                            'rounded-full px-2 py-0.5 text-[10px] font-medium',
                            rule.action === 'block' ? 'bg-rose-500/15 text-rose-300' : 'bg-focus/15 text-focus',
                          )}
                        >
                          {rule.action === 'block' ? 'Restricted' : 'Gentle Nudge'}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-400 mt-0.5">
                        Matches <code className="text-ink-300">*.{rule.domain}</code> and subdomains
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as Category)}
                        className="rounded border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1 text-xs text-ink-200"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editAction}
                        onChange={(e) => setEditAction(e.target.value as BlockingAction)}
                        className="rounded border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1 text-xs text-ink-200"
                      >
                        <option value="nudge">Nudge</option>
                        <option value="block">Restricted</option>
                      </select>
                      <Button
                        variant="primary"
                        className="px-2 py-1 text-[11px]"
                        onClick={() => handleSaveEdit(rule.domain)}
                      >
                        <Check size={12} /> Save
                      </Button>
                      <Button
                        variant="ghost"
                        className="px-2 py-1 text-[11px]"
                        onClick={() => setEditingDomain(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(rule)}
                        className="p-1.5 text-ink-400 hover:text-ink-100 transition-colors"
                        title="Edit rule"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRule(rule.domain)}
                        className="p-1.5 text-ink-400 hover:text-rose-400 transition-colors"
                        title="Delete rule"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
