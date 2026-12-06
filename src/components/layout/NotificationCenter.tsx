import { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ExternalLink,
  Moon,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  AppNotificationCategory,
  NotificationPreferences,
} from '../../types';
import {
  NOTIFICATION_CATEGORY_LABELS,
  isWithinQuietHours,
  requestDesktopNotificationPermission,
} from '../../shared/notifications';
import { Button, Card, cx } from '../ui/primitives';

interface NotificationCenterProps {
  notifications: AppNotification[];
  preferences: NotificationPreferences;
  onUpdateNotifications: (next: AppNotification[]) => void;
  onUpdatePreferences: (next: NotificationPreferences) => void;
  onNavigate?: (route: string) => void;
}

export function NotificationCenter({
  notifications,
  preferences,
  onUpdateNotifications,
  onUpdatePreferences,
  onNavigate,
}: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const [filterCat, setFilterCat] = useState<'all' | AppNotificationCategory>('all');
  const [showPrefs, setShowPrefs] = useState(false);
  const [permStatus, setPermStatus] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;
  const quietNow = isWithinQuietHours(preferences);

  const visible = notifications.filter(
    (n) => filterCat === 'all' || n.category === filterCat,
  );

  const handleEnableDesktop = async () => {
    const res = await requestDesktopNotificationPermission();
    setPermStatus(res);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        title="Notification Center"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--foreground)]"
      >
        {preferences.enabled ? <Bell size={15} /> : <BellOff size={15} />}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-bold text-[var(--primary-foreground)]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <Card
            className="h-full w-full max-w-md rounded-none rounded-l-3xl border-l border-[var(--border)] p-5 flex flex-col justify-between overflow-hidden"
            onClick={() => undefined}
          >
            <div onClick={(e) => e.stopPropagation()} className="flex flex-col h-full space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
                    <Bell size={15} className="text-[var(--primary)]" /> Notifications
                    {quietNow && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--background-secondary)] px-2 py-0.5 text-[10px] text-[var(--muted)]">
                        <Moon size={10} /> Quiet Hours
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {unreadCount} unread &middot; {notifications.length} total
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowPrefs((v) => !v)}
                    className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
                  >
                    {showPrefs ? 'Inbox' : 'Settings'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {showPrefs ? (
                <div className="flex-1 overflow-y-auto space-y-4 text-xs">
                  <label className="flex items-center justify-between rounded-xl border border-[var(--border)] p-3 cursor-pointer">
                    <span className="font-medium text-[var(--foreground)]">Enable Notifications</span>
                    <input
                      type="checkbox"
                      checked={preferences.enabled}
                      onChange={(e) =>
                        onUpdatePreferences({ ...preferences, enabled: e.target.checked })
                      }
                    />
                  </label>

                  <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                    <div className="font-medium text-[var(--foreground)]">Desktop Notifications</div>
                    <div className="text-[11px] text-[var(--muted)]">
                      Status: <strong className="capitalize">{permStatus}</strong>. Permission is only requested when you click below.
                    </div>
                    {permStatus !== 'granted' && permStatus !== 'unsupported' && (
                      <Button variant="subtle" onClick={handleEnableDesktop} className="text-xs px-3 py-1.5">
                        Enable Desktop Alerts
                      </Button>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="font-medium text-[var(--foreground)]">Quiet Hours</span>
                      <input
                        type="checkbox"
                        checked={preferences.quietHoursEnabled}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            quietHoursEnabled: e.target.checked,
                          })
                        }
                      />
                    </label>
                    {preferences.quietHoursEnabled && (
                      <div className="flex items-center gap-2 pt-1">
                        <span>From</span>
                        <input
                          type="number"
                          min={0}
                          max={23}
                          value={preferences.quietHoursStart}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              quietHoursStart: Number(e.target.value),
                            })
                          }
                          className="w-14 rounded border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1"
                        />
                        <span>to</span>
                        <input
                          type="number"
                          min={0}
                          max={23}
                          value={preferences.quietHoursEnd}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              quietHoursEnd: Number(e.target.value),
                            })
                          }
                          className="w-14 rounded border border-[var(--border)] bg-[var(--background-secondary)] px-2 py-1"
                        />
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                    <div className="font-medium text-[var(--foreground)]">Categories</div>
                    {(
                      [
                        ['sessionStart', 'Session Start'],
                        ['sessionComplete', 'Session Complete'],
                        ['breakStart', 'Break Start'],
                        ['breakComplete', 'Break Complete'],
                        ['dailyGoalReached', 'Daily Goal Reached'],
                        ['streakMilestone', 'Streak & Achievements'],
                        ['soundEnabled', 'Notification Chime'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex items-center justify-between cursor-pointer">
                        <span className="text-[var(--foreground-secondary)]">{label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(preferences[key])}
                          onChange={(e) =>
                            onUpdatePreferences({ ...preferences, [key]: e.target.checked })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Filter & Mark All Read */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <select
                      aria-label="Filter notifications"
                      value={filterCat}
                      onChange={(e) => setFilterCat(e.target.value as 'all' | AppNotificationCategory)}
                      className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-2.5 py-1.5 text-xs"
                    >
                      <option value="all">All Categories</option>
                      {Object.entries(NOTIFICATION_CATEGORY_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>{label}</option>
                      ))}
                    </select>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateNotifications(notifications.map((n) => ({ ...n, read: true })))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--primary)] hover:underline"
                      >
                        <CheckCheck size={13} /> Mark all read
                      </button>
                    )}
                  </div>

                  {/* Notification List */}
                  <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                    {visible.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center text-xs text-[var(--muted)]">
                        No notifications in this view.
                      </div>
                    ) : (
                      visible.map((n) => (
                        <div
                          key={n.id}
                          className={cx(
                            'rounded-2xl border p-3.5 text-xs space-y-1.5',
                            n.read
                              ? 'border-[var(--border)] bg-[var(--background-secondary)] opacity-75'
                              : 'border-[var(--border-hover)] bg-[var(--accent-soft)]',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-semibold uppercase text-[var(--primary)]">
                                {NOTIFICATION_CATEGORY_LABELS[n.category]}
                              </span>
                              <div className="font-semibold text-[var(--foreground)]">{n.title}</div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {!n.read && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateNotifications(
                                      notifications.map((item) =>
                                        item.id === n.id ? { ...item, read: true } : item,
                                      ),
                                    )
                                  }
                                  title="Mark as read"
                                  className="rounded p-1 text-[var(--primary)] hover:bg-[var(--hover-surface)]"
                                >
                                  <Check size={12} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateNotifications(notifications.filter((item) => item.id !== n.id))
                                }
                                title="Delete notification"
                                className="rounded p-1 text-[var(--muted)] hover:text-rose-400"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>

                          <p className="text-[11px] text-[var(--foreground-secondary)]">{n.body}</p>
                          <div className="flex items-center justify-between pt-1 text-[10px] text-[var(--muted)]">
                            <span>{new Date(n.createdAt).toLocaleString()}</span>
                            {n.targetRoute && onNavigate && (
                              <button
                                type="button"
                                onClick={() => {
                                  onNavigate(n.targetRoute!);
                                  setOpen(false);
                                }}
                                className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
                              >
                                Open <ExternalLink size={10} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
