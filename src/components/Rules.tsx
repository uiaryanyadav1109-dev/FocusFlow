import { useState } from 'react';
import { Plus, Trash2, Search, Sliders, ShieldCheck } from 'lucide-react';
import { normalizeDomain } from '../shared/domains';
import { repo } from '../shared/repository';
import { CATEGORIES, type Category, type Rule, type Settings } from '../shared/types';
import { Button, Card, Chip, Label, Toggle } from './ui';

const PRESET_PACKS: { name: string; domains: { domain: string; category: Category }[] }[] = [
  {
    name: 'Social Media',
    domains: [
      { domain: 'instagram.com', category: 'Social Media' },
      { domain: 'twitter.com', category: 'Social Media' },
      { domain: 'x.com', category: 'Social Media' },
      { domain: 'facebook.com', category: 'Social Media' },
      { domain: 'tiktok.com', category: 'Social Media' },
      { domain: 'reddit.com', category: 'Social Media' },
    ],
  },
  {
    name: 'Streaming & Video',
    domains: [
      { domain: 'youtube.com', category: 'Entertainment' },
      { domain: 'netflix.com', category: 'Entertainment' },
      { domain: 'twitch.tv', category: 'Entertainment' },
      { domain: 'disneyplus.com', category: 'Entertainment' },
      { domain: 'primevideo.com', category: 'Entertainment' },
    ],
  },
  {
    name: 'News & Tabloids',
    domains: [
      { domain: 'cnn.com', category: 'News' },
      { domain: 'bbc.com', category: 'News' },
      { domain: 'nytimes.com', category: 'News' },
      { domain: 'dailymail.co.uk', category: 'News' },
    ],
  },
];

export function Rules({ settings }: { settings: Settings }) {
  const [domain, setDomain] = useState('');
  const [category, setCategory] = useState<Category>('Custom');
  const [filterQuery, setFilterQuery] = useState('');
  const [error, setError] = useState('');

  const save = (next: Partial<Settings>) => repo.saveSettings({ ...settings, ...next });
  const setRules = (rules: Rule[]) => save({ rules });

  function add() {
    const d = normalizeDomain(domain);
    if (!d) return setError('Enter a domain like example.com.');
    if (settings.rules.some((r) => r.domain === d)) return setError(`${d} is already on the list.`);
    setError('');
    setDomain('');
    void setRules([...settings.rules, { domain: d, category, enabled: true }]);
  }

  function applyPreset(pack: typeof PRESET_PACKS[number]) {
    const existing = new Set(settings.rules.map((r) => r.domain));
    const toAdd = pack.domains
      .filter((d) => !existing.has(d.domain))
      .map((d) => ({ domain: d.domain, category: d.category, enabled: true }));

    if (toAdd.length === 0) {
      setError(`All domains in ${pack.name} are already on your watchlist.`);
      return;
    }
    setError('');
    void setRules([...settings.rules, ...toAdd]);
  }

  const filteredRules = settings.rules.filter((r) =>
    r.domain.toLowerCase().includes(filterQuery.toLowerCase()) ||
    r.category.toLowerCase().includes(filterQuery.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Quick Preset Packs */}
      <Card className="space-y-3 border-focus/20 bg-focus/5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-focus">
          <ShieldCheck size={16} />
          <span>Quick Preset Distraction Packs</span>
        </div>
        <p className="text-xs text-ink-300">
          One-click add common rabbit holes to your check-in watchlist:
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {PRESET_PACKS.map((pack) => (
            <button
              key={pack.name}
              type="button"
              onClick={() => applyPreset(pack)}
              className="flex items-center gap-1.5 rounded-lg border border-focus/40 bg-focus/10 px-3 py-1.5 text-xs font-medium text-focus hover:bg-focus/20 transition-all"
            >
              <Plus size={13} /> {pack.name}
            </button>
          ))}
        </div>
      </Card>

      {/* Main Watchlist Card */}
      <Card className="space-y-4">
        <div>
          <Label>Watchlist</Label>
          <p className="text-sm text-ink-300">
            These aren&rsquo;t hard-blocked. They just trigger a gentle check-in when you open them mid-session. Subdomains are covered automatically.
          </p>
        </div>

        {/* Add Domain Form */}
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="Add a site, e.g. netflix.com"
            aria-label="Domain to add"
            className="min-w-[200px] flex-1 rounded-lg border border-ink-600 bg-ink-800 px-3 py-2.5 text-sm text-ink-100 placeholder:text-ink-500 focus:border-focus focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            aria-label="Category"
            className="rounded-lg border border-ink-600 bg-ink-800 px-3 py-2.5 text-sm text-ink-100 focus:border-focus focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <Button type="submit" variant="primary">
            <Plus size={15} /> Add
          </Button>
        </form>
        {error && <p className="text-sm text-nudge">{error}</p>}

        {/* Search / Filter */}
        <div className="relative pt-2">
          <Search size={14} className="absolute left-3 top-5 text-ink-400" />
          <input
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter domains or categories..."
            className="w-full rounded-lg border border-ink-700 bg-ink-800/80 pl-9 pr-3 py-2 text-xs text-ink-200 placeholder:text-ink-500 focus:outline-none focus:border-focus"
          />
        </div>

        {/* Rules List */}
        <ul className="divide-y divide-ink-700/60 max-h-96 overflow-y-auto">
          {filteredRules.map((r) => (
            <li key={r.domain} className="flex items-center gap-3 py-2.5">
              <Toggle
                checked={r.enabled}
                label={`Watch ${r.domain}`}
                onChange={(v) => void setRules(settings.rules.map((x) => (x.domain === r.domain ? { ...x, enabled: v } : x)))}
              />
              <span className={`flex-1 text-sm ${r.enabled ? 'text-ink-100 font-medium' : 'text-ink-400 line-through'}`}>
                {r.domain}
              </span>
              <select
                value={r.category}
                aria-label={`Category for ${r.domain}`}
                onChange={(e) =>
                  void setRules(
                    settings.rules.map((x) => (x.domain === r.domain ? { ...x, category: e.target.value as Category } : x)),
                  )
                }
                className="rounded-md border border-ink-700 bg-ink-800 px-2 py-1 text-xs text-ink-200"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <button
                aria-label={`Remove ${r.domain}`}
                className="rounded-md p-1.5 text-ink-400 hover:bg-ink-800 hover:text-nudge transition-colors"
                onClick={() => void setRules(settings.rules.filter((x) => x.domain !== r.domain))}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
          {filteredRules.length === 0 && (
            <li className="py-6 text-center text-xs text-ink-400">No domains matching &ldquo;{filterQuery}&rdquo;.</li>
          )}
        </ul>
      </Card>

      {/* Preferences Card */}
      <Card className="space-y-5">
        <div className="flex items-center gap-2">
          <Sliders size={16} className="text-focus" />
          <Label>Preferences & Targets</Label>
        </div>

        <div>
          <div className="mb-2 text-sm text-ink-100">Daily focus target goal</div>
          <div className="flex flex-wrap gap-2">
            {[60, 90, 120, 180, 240].map((m) => (
              <Chip
                key={m}
                active={(settings.dailyGoalMinutes || 120) === m}
                onClick={() => void save({ dailyGoalMinutes: m })}
              >
                {m >= 60 ? `${m / 60}h` : `${m}m`} target
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-sm text-ink-100">When I say &ldquo;this is relevant&rdquo;, allow the site for</div>
          <div className="flex gap-2">
            {([5, 10] as const).map((m) => (
              <Chip key={m} active={settings.whitelistMinutes === m} onClick={() => void save({ whitelistMinutes: m })}>
                {m} minutes
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-sm text-ink-100">Strict mode pause before options unlock</div>
          <div className="flex gap-2">
            {[5, 10, 20].map((s) => (
              <Chip key={s} active={settings.strictCooldownSec === s} onClick={() => void save({ strictCooldownSec: s })}>
                {s} seconds
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-ink-800">
          <div className="text-sm text-ink-100">Desktop notifications when a session or break ends</div>
          <Toggle
            checked={settings.notifications}
            label="Notifications"
            onChange={(v) => void save({ notifications: v })}
          />
        </div>
      </Card>
    </div>
  );
}
