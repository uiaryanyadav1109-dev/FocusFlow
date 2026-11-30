import { useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Clock,
  Play,
  Plus,
  Trash2,
  CalendarCheck,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import type { PlannedTask, CalendarEvent, Settings, TaskPriority } from '../types';
import { send } from '../shared/client';
import { repo } from '../shared/repository';
import { Button, Card, Label, Chip, cx } from './ui';
import { dur } from '../utils/time';

const MOCK_CALENDAR_EVENTS: CalendarEvent[] = [
  { id: 'cal-1', title: 'Team Sync & Standup', startTime: Date.now() + 1800000, endTime: Date.now() + 3600000 },
  { id: 'cal-2', title: 'Architecture Review', startTime: Date.now() + 7200000, endTime: Date.now() + 10800000 },
];

export function FocusPlanning({ settings }: { settings: Settings }) {
  const [tasks, setTasks] = useState<PlannedTask[]>(() => settings.plannedTasks || [
    { id: 'p1', title: 'Deep code review and test assertions', estimatedMinutes: 50, priority: 'high', completed: false },
    { id: 'p2', title: 'Write technical documentation', estimatedMinutes: 25, priority: 'medium', completed: false },
  ]);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newEstMinutes, setNewEstMinutes] = useState(25);
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [gcalConnected, setGcalConnected] = useState<boolean>(!!settings.googleCalendarConnected);
  const [authMsg, setAuthMsg] = useState('');

  const saveTasks = (updated: PlannedTask[]) => {
    setTasks(updated);
    void repo.saveSettings({ ...settings, plannedTasks: updated });
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    const task: PlannedTask = {
      id: String(Date.now()),
      title: newTaskTitle.trim(),
      estimatedMinutes: newEstMinutes,
      priority: newPriority,
      completed: false,
    };
    saveTasks([...tasks, task]);
    setNewTaskTitle('');
  };

  const handleToggleCompleted = (id: string) => {
    saveTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const handleDeleteTask = (id: string) => {
    saveTasks(tasks.filter((t) => t.id !== id));
  };

  const handleStartTaskSession = (task: PlannedTask) => {
    void send({
      type: 'START',
      goal: task.title,
      tag: 'Deep Work',
      minutes: task.estimatedMinutes,
      sensitivity: settings.defaultSensitivity || 'moderate',
      tasks: [{ id: task.id, title: task.title, completed: false, priority: task.priority }],
    });
  };

  const totalPlannedMinutes = tasks.reduce((acc, t) => acc + (t.completed ? 0 : t.estimatedMinutes), 0);

  // Google Calendar Mock OAuth Flow
  const handleToggleGoogleCalendar = () => {
    if (gcalConnected) {
      setGcalConnected(false);
      void repo.saveSettings({ ...settings, googleCalendarConnected: false });
      setAuthMsg('Google Calendar disconnected.');
      setTimeout(() => setAuthMsg(''), 2000);
    } else {
      // Simulate OAuth consent popup
      setAuthMsg('Connecting to Google Calendar...');
      setTimeout(() => {
        setGcalConnected(true);
        void repo.saveSettings({ ...settings, googleCalendarConnected: true });
        setAuthMsg('Connected securely via Google OAuth 2.0 (read-only calendar access).');
        setTimeout(() => setAuthMsg(''), 3000);
      }, 800);
    }
  };

  return (
    <div className="space-y-6 text-ink-100 animate-fade-in">
      {/* 1. Header & Planning Summary */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarCheck size={20} className="text-focus" />
              <h2 className="font-serif text-2xl text-ink-100">Daily Focus Planning</h2>
            </div>
            <p className="text-xs text-ink-400 mt-1">
              Structure your day into intentional focus blocks before starting work.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="rounded-xl border border-ink-800 bg-ink-900/60 px-4 py-2 text-right">
              <div className="font-semibold text-focus text-sm tabular-nums">{totalPlannedMinutes}m</div>
              <div className="text-[10px] text-ink-400 uppercase">Remaining Planned</div>
            </div>
            <div className="rounded-xl border border-ink-800 bg-ink-900/60 px-4 py-2 text-right">
              <div className="font-semibold text-ink-100 text-sm tabular-nums">{settings.dailyGoalMinutes}m</div>
              <div className="text-[10px] text-ink-400 uppercase">Daily Goal Target</div>
            </div>
          </div>
        </div>
      </Card>

      {/* 2. Add Planned Task */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-ink-100">Plan a Focus Block</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
            placeholder="What single outcome will you achieve?"
            className="flex-1 rounded-lg border border-ink-700 bg-ink-800 px-3.5 py-2 text-xs text-ink-100 placeholder-ink-400 focus:border-focus focus:outline-none"
          />
          <select
            value={newEstMinutes}
            onChange={(e) => setNewEstMinutes(Number(e.target.value))}
            className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-xs text-ink-200 focus:outline-none"
          >
            <option value={15}>15 Minutes</option>
            <option value={25}>25 Minutes</option>
            <option value={45}>45 Minutes</option>
            <option value={60}>60 Minutes</option>
            <option value={90}>90 Minutes</option>
          </select>
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
            className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-xs text-ink-200 focus:outline-none"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <Button variant="primary" onClick={handleAddTask} className="px-4 py-2 text-xs">
            <Plus size={14} /> Add Block
          </Button>
        </div>
      </Card>

      {/* 3. Planned Tasks Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-ink-100">Today&apos;s Focus Schedule</h3>
          {tasks.length === 0 ? (
            <Card className="p-8 text-center text-xs text-ink-400">
              No focus blocks planned yet. Add your first objective above.
            </Card>
          ) : (
            tasks.map((task) => (
              <Card
                key={task.id}
                className={cx(
                  'p-4 flex items-center justify-between gap-3 transition-colors',
                  task.completed ? 'opacity-60 bg-ink-950/40 border-ink-850' : 'hover:border-ink-700',
                )}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggleCompleted(task.id)}
                    className="rounded border-ink-700 text-focus focus:ring-0 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <div className={cx('text-sm font-medium truncate', task.completed ? 'line-through text-ink-400' : 'text-ink-100')}>
                      {task.title}
                    </div>
                    <div className="text-[11px] text-ink-400 flex items-center gap-2 mt-0.5">
                      <span className="tabular-nums">{task.estimatedMinutes}m duration</span>
                      <span>&middot;</span>
                      <span
                        className={cx(
                          'uppercase text-[9px] font-bold px-1.5 py-0.2 rounded',
                          task.priority === 'high'
                            ? 'bg-rose-500/20 text-rose-300'
                            : task.priority === 'low'
                            ? 'bg-ink-800 text-ink-400'
                            : 'bg-amber-500/20 text-amber-300',
                        )}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!task.completed && (
                    <Button
                      variant="primary"
                      className="px-3 py-1.5 text-xs"
                      onClick={() => handleStartTaskSession(task)}
                      title="Launch timer with this task"
                    >
                      <Play size={12} /> Start Session
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task.id)}
                    className="p-1.5 text-ink-400 hover:text-rose-400 transition-colors"
                    title="Delete planned block"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* 4. Google Calendar Integration Sidecard */}
        <div className="space-y-4">
          <Card className="p-5 space-y-4 border-ink-800 bg-ink-900/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-focus" />
                <h3 className="text-sm font-semibold text-ink-100">Google Calendar</h3>
              </div>
              <span
                className={cx(
                  'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase',
                  gcalConnected ? 'bg-focus/20 text-focus' : 'bg-ink-800 text-ink-400',
                )}
              >
                {gcalConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>

            <p className="text-xs text-ink-400 leading-relaxed">
              Find free focus windows between your scheduled meetings without modifying your calendar.
            </p>

            {authMsg && (
              <div className="rounded-lg bg-focus/15 p-2.5 text-xs text-focus animate-fade-in">
                {authMsg}
              </div>
            )}

            {gcalConnected ? (
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-300">
                  Upcoming Commitments Today:
                </div>
                <div className="space-y-2">
                  {MOCK_CALENDAR_EVENTS.map((evt) => (
                    <div key={evt.id} className="rounded-lg border border-ink-800 bg-ink-950/60 p-2.5 text-xs">
                      <div className="font-medium text-ink-200">{evt.title}</div>
                      <div className="text-[10px] text-ink-400 mt-0.5">
                        {new Date(evt.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                        {new Date(evt.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-focus/30 bg-focus/5 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-focus">
                    <Sparkles size={13} /> Suggested Focus Window
                  </div>
                  <div className="text-xs text-ink-300">
                    You have an open 45-minute window right now before your next sync.
                  </div>
                  <Button
                    variant="subtle"
                    className="w-full text-xs"
                    onClick={() =>
                      handleStartTaskSession({
                        id: 'window-session',
                        title: 'Pre-Meeting Focus Block',
                        estimatedMinutes: 45,
                        priority: 'high',
                        completed: false,
                      })
                    }
                  >
                    Start 45m Suggested Block <ChevronRight size={13} />
                  </Button>
                </div>

                <Button
                  variant="ghost"
                  className="w-full text-xs text-ink-400 hover:text-rose-400"
                  onClick={handleToggleGoogleCalendar}
                >
                  Disconnect Google Calendar
                </Button>
              </div>
            ) : (
              <Button variant="primary" className="w-full text-xs" onClick={handleToggleGoogleCalendar}>
                Connect Google Calendar
              </Button>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
