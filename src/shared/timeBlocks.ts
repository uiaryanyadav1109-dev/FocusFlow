import type { TaskItem, TimeBlock } from '../types';
import { getLocalDateStr, scoreTaskUrgency } from './planner';

export function formatMinutesAsTime(minutesFromMidnight: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(minutesFromMidnight)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getBlocksForDate(blocks: TimeBlock[], dateStr: string): TimeBlock[] {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = dt.getDay();

  return blocks
    .filter((b) => {
      if (b.date === dateStr) return true;
      if (!b.recurrence || b.recurrence === 'none' || b.date > dateStr) return false;
      if (b.recurrence === 'daily') return true;
      if (b.recurrence === 'weekdays') return dow >= 1 && dow <= 5;
      if (b.recurrence === 'weekly') {
        const [by, bm, bd] = b.date.split('-').map(Number);
        return new Date(by, bm - 1, bd).getDay() === dow;
      }
      return false;
    })
    .sort((a, b) => a.startMinute - b.startMinute);
}

/**
 * Returns a Set of block IDs that overlap with at least one other block on the same date.
 */
export function detectOverlappingBlockIds(dayBlocks: TimeBlock[]): Set<string> {
  const overlaps = new Set<string>();
  const sorted = [...dayBlocks]
    .filter((b) => b.status !== 'skipped')
    .sort((a, b) => a.startMinute - b.startMinute);

  for (let i = 0; i < sorted.length; i += 1) {
    const a = sorted[i];
    const aEnd = a.startMinute + a.durationMinutes;
    for (let j = i + 1; j < sorted.length; j += 1) {
      const b = sorted[j];
      if (b.startMinute < aEnd) {
        overlaps.add(a.id);
        overlaps.add(b.id);
      } else {
        break;
      }
    }
  }
  return overlaps;
}

/**
 * Places top unscheduled tasks into open gaps for `dateStr` starting from `startHour`.
 */
export function planTasksIntoDayBlocks(
  tasks: TaskItem[],
  existingBlocks: TimeBlock[],
  dateStr: string = getLocalDateStr(),
  startHour = 9,
  endHour = 18,
): TimeBlock[] {
  const dayBlocks = getBlocksForDate(existingBlocks, dateStr).filter((b) => b.status !== 'skipped');
  const alreadyLinkedTaskIds = new Set(existingBlocks.map((b) => b.taskId).filter(Boolean));

  const candidates = tasks
    .filter((t) => !t.completed && !alreadyLinkedTaskIds.has(t.id))
    .sort((a, b) => scoreTaskUrgency(b, dateStr) - scoreTaskUrgency(a, dateStr))
    .slice(0, 5);

  const created: TimeBlock[] = [];
  let cursor = startHour * 60;
  const limit = endHour * 60;

  const isSlotFree = (start: number, durMin: number) => {
    const end = start + durMin;
    if (end > limit) return false;
    const all = [...dayBlocks, ...created];
    return !all.some(
      (b) => start < b.startMinute + b.durationMinutes && end > b.startMinute,
    );
  };

  for (const task of candidates) {
    const durMin = Math.max(15, task.estimatedMinutes || 25);
    while (cursor + durMin <= limit && !isSlotFree(cursor, durMin)) {
      cursor += 15;
    }
    if (cursor + durMin > limit) break;

    created.push({
      id: `blk-${Date.now()}-${created.length}`,
      title: task.title,
      date: dateStr,
      startMinute: cursor,
      durationMinutes: durMin,
      tag: task.tag || 'Deep Work',
      priority: task.priority || 'medium',
      taskId: task.id,
      status: 'scheduled',
      recurrence: 'none',
    });
    cursor += durMin + 10; // leave a 10m buffer between auto-planned blocks
  }

  return created;
}
