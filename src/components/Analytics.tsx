import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Lightbulb, CheckSquare } from 'lucide-react';
import { repo } from '../shared/repository';
import { DAY, dailySeries, insight, startOfDay, summarize, tagBreakdown } from '../shared/analytics';
import { dur, hoursStr } from '../shared/time';
import type { SessionRecord, Settings, Tag } from '../shared/types';
import { Button, Card, Chip, Label } from './ui';
import { GamificationWidget } from './GamificationWidget';
import { DataExport } from './DataExport';

const TAG_COLORS: Record<Tag, string> = {
  Study: '#10B981',
  'Deep Work': '#60A5FA',
  Writing: '#F59E0B',
  Research: '#A78BFA',
  Admin: '#94A3B8',
};

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card className="p-4 border-ink-700/80 bg-ink-900/90 shadow-md">
      <Label>{label}</Label>
      <div className="font-serif text-3xl text-ink-100">{value}</div>
      <div className="mt-1 text-xs text-ink-300">{sub}</div>
    </Card>
  );
}

function BarChart({ data }: { data: { label: string; focusedMs: number; plannedMs: number }[] }) {
  const W = 560;
  const H = 210;
  const pad = { l: 34, r: 8, t: 14, b: 26 };
  const maxH = Math.max(2, Math.ceil(Math.max(...data.map((d) => Math.max(d.plannedMs, d.focusedMs))) / 3_600_000));
  const bw = (W - pad.l - pad.r) / data.length;
  const y = (h: number) => pad.t + (H - pad.t - pad.b) * (1 - h / maxH);
  const ticks = [0, Math.round(maxH / 2), maxH];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Focus hours per day, last 7 days">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#1E242D" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#6B7686">
            {t}h
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = pad.l + i * bw + bw * 0.18;
        const w = bw * 0.64;
        const fh = d.focusedMs / 3_600_000;
        const ph = d.plannedMs / 3_600_000;
        return (
          <g key={i}>
            <rect x={x} y={y(ph)} width={w} height={y(0) - y(ph)} rx="4" fill="#2A323D" />
            <rect x={x} y={y(fh)} width={w} height={y(0) - y(fh)} rx="4" fill="#10B981" />
            {fh > 0 && (
              <text x={x + w / 2} y={y(Math.max(fh, ph)) - 5} textAnchor="middle" fontSize="10" fill="#C5CCD6">
                {fh.toFixed(1)}
              </text>
            )}
            <text x={x + w / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#9AA4B2">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Donut({ data }: { data: { tag: Tag; ms: number }[] }) {
  const total = data.reduce((a, d) => a + d.ms, 0);
  const r = 54;
  const c = 2 * Math.PI * r;
  let acc = 0;
  if (!total) return <div className="py-10 text-center text-sm text-ink-400">No sessions in this range yet.</div>;
  return (
    <div className="flex items-center gap-6">
      <svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label="Focus time by type of work">
        <g transform="rotate(-90 75 75)">
          {data.map((d) => {
            const len = (d.ms / total) * c;
            const el = (
              <circle
                key={d.tag}
                cx="75"
                cy="75"
                r={r}
                fill="none"
                stroke={TAG_COLORS[d.tag]}
                strokeWidth="20"
                strokeDasharray={`${Math.max(len - 2, 0)} ${c}`}
                strokeDashoffset={-acc}
              />
            );
            acc += len;
            return el;
          })}
        </g>
        <text x="75" y="73" textAnchor="middle" fontSize="20" fill="#E6EAF0" fontFamily="Georgia, serif">
          {hoursStr(total)}h
        </text>
        <text x="75" y="91" textAnchor="middle" fontSize="10" fill="#6B7686">
          focused
        </text>
      </svg>
      <ul className="space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.tag} className="flex items-center gap-2 text-ink-200">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: TAG_COLORS[d.tag] }} />
            {d.tag}
            <span className="ml-auto pl-4 tabular-nums text-ink-400">{dur(d.ms)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Analytics({ history, settings }: { history: SessionRecord[]; settings: Settings }) {
  const [range, setRange] = useState<'today' | 'week'>('week');
  const now = Date.now();
  const hasSample = history.some((r) => r.id.startsWith('mock-'));

  const { s, series, tags, tip, recent } = useMemo(() => {
    const from = range === 'today' ? startOfDay(now) : startOfDay(now) - 6 * DAY;
    const inRange = history.filter((r) => r.startedAt >= from);
    return {
      s: summarize(history, from),
      series: dailySeries(history, now, 7),
      tags: tagBreakdown(inRange),
      tip: insight(history),
      recent: [...history].sort((a, b) => b.startedAt - a.startedAt).slice(0, 8),
    };
  }, [history, range, now]);

  const pct = s.plannedMs ? Math.round((s.focusedMs / s.plannedMs) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Gamification & Streaks */}
      <GamificationWidget history={history} settings={settings} />

      {/* Date Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Chip active={range === 'today'} onClick={() => setRange('today')}>
            Today
          </Chip>
          <Chip active={range === 'week'} onClick={() => setRange('week')}>
            Last 7 days
          </Chip>
        </div>
        {hasSample && (
          <div className="flex items-center gap-3 text-xs text-ink-400">
            Showing sample data alongside your sessions.
            <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => void repo.clearSampleData()}>
              Clear sample data
            </Button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Deep work" value={dur(s.focusedMs)} sub={`${pct}% of ${dur(s.plannedMs)} planned`} />
        <Kpi label="Nudges heeded" value={String(s.heeded)} sub={`of ${s.shown} check-ins`} />
        <Kpi
          label="Intent completion"
          value={`${Math.round(s.completionRate * 100)}%`}
          sub={`${s.completed} of ${s.sessions} sessions`}
        />
        <Kpi label="Time protected (est.)" value={dur(s.savedMs)} sub="~5 min per heeded check-in" />
      </div>

      {/* Weekly Insight */}
      <Card className="flex gap-3 border-focus/30 bg-focus/5 shadow-md">
        <Lightbulb size={18} className="mt-0.5 shrink-0 text-focus" />
        <div>
          <Label>Weekly insight</Label>
          <p className="font-serif text-lg leading-snug text-ink-100">{tip}</p>
        </div>
      </Card>

      {/* Charts Grid */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <Label>Focus hours per day</Label>
            <div className="flex items-center gap-3 text-[11px] text-ink-400">
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-2 w-2 rounded-sm bg-focus" /> focused
              </span>
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-2 w-2 rounded-sm bg-ink-600" /> planned
              </span>
            </div>
          </div>
          <BarChart data={series} />
        </Card>
        <Card className="lg:col-span-2">
          <Label>Where your focus goes</Label>
          <Donut data={tags} />
        </Card>
      </div>

      {/* Recent Sessions List with Task Count */}
      <Card>
        <Label>Recent focus sessions</Label>
        {recent.length === 0 ? (
          <p className="text-sm text-ink-400">Nothing yet. Start your first session.</p>
        ) : (
          <ul className="divide-y divide-ink-700/60">
            {recent.map((r) => {
              const completedTasks = r.tasks?.filter((t) => t.completed).length ?? 0;
              const totalTasks = r.tasks?.length ?? 0;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  {r.completed ? (
                    <CheckCircle2 size={16} className="shrink-0 text-focus" />
                  ) : (
                    <Circle size={16} className="shrink-0 text-ink-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-ink-100">{r.goal}</div>
                    {totalTasks > 0 && (
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-400">
                        <CheckSquare size={11} className="text-focus" />
                        <span>
                          {completedTasks}/{totalTasks} sub-tasks completed
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="hidden rounded-full bg-ink-800 px-2 py-0.5 text-xs text-ink-400 sm:inline">
                    {r.tag}
                  </span>
                  <span className="w-24 text-right tabular-nums text-xs font-semibold text-ink-300">
                    {dur(r.focusedMs)} / {dur(r.plannedMs)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Data Export & Backup Card */}
      <DataExport history={history} settings={settings} />
    </div>
  );
}
