import type { JournalEntry } from '../types';

export function filterJournalEntries(
  entries: JournalEntry[],
  options: {
    query?: string;
    dateKey?: string;
    favoritesOnly?: boolean;
    tag?: string;
  },
): JournalEntry[] {
  const q = (options.query || '').trim().toLowerCase();
  return entries.filter((e) => {
    if (options.favoritesOnly && !e.favorite) return false;
    if (options.dateKey && e.dateKey !== options.dateKey) return false;
    if (options.tag && !e.tags.includes(options.tag)) return false;
    if (q) {
      const hay = [
        e.title,
        e.content,
        ...e.tags,
        e.prompts?.workedOn || '',
        e.prompts?.wentWell || '',
        e.prompts?.distracted || '',
        e.prompts?.learned || '',
        e.prompts?.nextStep || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function exportJournalMarkdown(entries: JournalEntry[]): string {
  const sorted = [...entries].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  return sorted
    .map((e) => {
      const lines = [
        `## ${e.title || 'Untitled Entry'} (${e.dateKey})`,
        `Type: ${e.type}${e.mood ? ` | Mood: ${e.mood}/5` : ''}${e.energy ? ` | Energy: ${e.energy}/5` : ''}`,
        e.tags.length > 0 ? `Tags: ${e.tags.join(', ')}` : '',
        '',
        e.content,
      ];
      if (e.prompts) {
        const p = e.prompts;
        if (p.workedOn) lines.push(`- **What I worked on:** ${p.workedOn}`);
        if (p.wentWell) lines.push(`- **What went well:** ${p.wentWell}`);
        if (p.distracted) lines.push(`- **What distracted me:** ${p.distracted}`);
        if (p.learned) lines.push(`- **What I learned:** ${p.learned}`);
        if (p.nextStep) lines.push(`- **Next step:** ${p.nextStep}`);
      }
      return lines.filter((l) => l !== '').join('\n');
    })
    .join('\n\n---\n\n');
}
