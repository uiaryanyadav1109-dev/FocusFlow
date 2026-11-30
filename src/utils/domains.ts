import type { CustomRulePack, Rule, ScheduleWindow } from '../types';

export const DEFAULT_RULES: Rule[] = [
  { domain: 'youtube.com', category: 'Entertainment', enabled: true, action: 'nudge' },
  { domain: 'twitch.tv', category: 'Entertainment', enabled: true, action: 'nudge' },
  { domain: 'reddit.com', category: 'Social Media', enabled: true, action: 'nudge' },
  { domain: 'x.com', category: 'Social Media', enabled: true, action: 'nudge' },
  { domain: 'twitter.com', category: 'Social Media', enabled: true, action: 'nudge' },
  { domain: 'instagram.com', category: 'Social Media', enabled: true, action: 'nudge' },
  { domain: 'tiktok.com', category: 'Social Media', enabled: true, action: 'nudge' },
  { domain: 'facebook.com', category: 'Social Media', enabled: true, action: 'nudge' },
  { domain: 'news.ycombinator.com', category: 'News', enabled: false, action: 'nudge' },
  { domain: 'cnn.com', category: 'News', enabled: false, action: 'nudge' },
  { domain: 'nytimes.com', category: 'News', enabled: false, action: 'nudge' },
  { domain: 'amazon.com', category: 'Shopping', enabled: false, action: 'nudge' },
  { domain: 'ebay.com', category: 'Shopping', enabled: false, action: 'nudge' },
  { domain: 'steampowered.com', category: 'Gaming', enabled: false, action: 'nudge' },
];

export const PRESET_PACKS = [
  {
    id: 'social-media',
    name: 'Social Media Core',
    category: 'Social Media' as const,
    description: 'Instagram, Twitter/X, TikTok, Reddit, Facebook',
    domains: ['instagram.com', 'x.com', 'twitter.com', 'tiktok.com', 'reddit.com', 'facebook.com', 'threads.net'],
  },
  {
    id: 'streaming-video',
    name: 'Streaming & Video',
    category: 'Entertainment' as const,
    description: 'YouTube, Twitch, Netflix, Disney+, Prime Video',
    domains: ['youtube.com', 'twitch.tv', 'netflix.com', 'disneyplus.com', 'primevideo.com', 'hulu.com'],
  },
  {
    id: 'news-forums',
    name: 'News & Media Feeds',
    category: 'News' as const,
    description: 'Hacker News, NYTimes, CNN, BBC, Daily Mail',
    domains: ['news.ycombinator.com', 'nytimes.com', 'cnn.com', 'bbc.com', 'theguardian.com'],
  },
  {
    id: 'shopping',
    name: 'Online Shopping & Retail',
    category: 'Shopping' as const,
    description: 'Amazon, eBay, AliExpress, Target',
    domains: ['amazon.com', 'ebay.com', 'aliexpress.com', 'walmart.com', 'target.com'],
  },
  {
    id: 'gaming',
    name: 'Gaming & Platforms',
    category: 'Gaming' as const,
    description: 'Steam, Discord, Roblox, Epic Games',
    domains: ['steampowered.com', 'discord.com', 'roblox.com', 'epicgames.com'],
  },
];

/**
 * Normalizes input domain strings.
 * Handles inputs like:
 * - "https://www.youtube.com/watch?v=123" -> "youtube.com"
 * - "HTTP://SUB.DOMAIN.CO.UK:8080/path?q=1" -> "sub.domain.co.uk"
 * - "www.reddit.com/" -> "reddit.com"
 * - "x.com" -> "x.com"
 * Returns null if the domain is structurally invalid.
 */
export function normalizeDomain(input: string): string | null {
  if (!input) return null;
  let v = input.trim().toLowerCase();

  // Strip protocol
  v = v.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');

  // Strip path, query params, hash, and port
  v = v.split(/[/?#:]/)[0];

  // Strip leading www.
  v = v.replace(/^www\./, '');

  // Strip trailing dot
  v = v.replace(/\.+$/, '');

  // Validate valid domain format: must contain at least one dot, valid hostname chars
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(v)) {
    return null;
  }

  // Reject local/internal loopback addresses
  if (v === 'localhost' || v === '127.0.0.1') return null;

  return v;
}

/**
 * Validates whether a domain input is structurally valid without mutating.
 */
export function isValidDomain(input: string): boolean {
  return normalizeDomain(input) !== null;
}

/**
 * Checks whether the current timestamp is within the active schedule window.
 */
export function isWithinSchedule(sched?: ScheduleWindow, now = Date.now()): boolean {
  if (!sched || !sched.enabled) return true;
  const d = new Date(now);
  const currentDay = d.getDay();
  const currentHour = d.getHours();

  if (sched.days && sched.days.length > 0 && !sched.days.includes(currentDay)) {
    return false;
  }

  if (sched.startHour <= sched.endHour) {
    return currentHour >= sched.startHour && currentHour < sched.endHour;
  } else {
    // Over midnight (e.g., 22 to 6)
    return currentHour >= sched.startHour || currentHour < sched.endHour;
  }
}

/**
 * Matches a hostname against a set of rules, prioritizing the most specific rule match.
 * Example: a rule for 'sub.youtube.com' will match ahead of a generic 'youtube.com'.
 */
export function matchRule(rules: Rule[], hostname: string): Rule | null {
  const host = normalizeDomain(hostname);
  if (!host) return null;

  let best: Rule | null = null;
  for (const r of rules) {
    if (!r.enabled) continue;
    const ruleDomain = normalizeDomain(r.domain);
    if (!ruleDomain) continue;

    // Exact match or subdomain match (.youtube.com matches m.youtube.com, music.youtube.com)
    if (host === ruleDomain || host.endsWith('.' + ruleDomain)) {
      if (!best || ruleDomain.length > best.domain.length) {
        best = r;
      }
    }
  }
  return best;
}
