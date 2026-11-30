import type { Rule } from './types';

export const DEFAULT_RULES: Rule[] = [
  { domain: 'youtube.com', category: 'Entertainment', enabled: true },
  { domain: 'twitch.tv', category: 'Entertainment', enabled: true },
  { domain: 'reddit.com', category: 'Social Media', enabled: true },
  { domain: 'x.com', category: 'Social Media', enabled: true },
  { domain: 'twitter.com', category: 'Social Media', enabled: true },
  { domain: 'instagram.com', category: 'Social Media', enabled: true },
  { domain: 'tiktok.com', category: 'Social Media', enabled: true },
  { domain: 'news.ycombinator.com', category: 'News', enabled: false },
  { domain: 'cnn.com', category: 'News', enabled: false },
  { domain: 'nytimes.com', category: 'News', enabled: false },
];

/** Accepts "https://www.youtube.com/watch?v=1", "YouTube.com", etc. Returns null if invalid. */
export function normalizeDomain(input: string): string | null {
  let v = input.trim().toLowerCase();
  v = v.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  v = v.split(/[/?#:]/)[0];
  v = v.replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v)) return null;
  return v;
}

export function matchRule(rules: Rule[], hostname: string): Rule | null {
  const host = normalizeDomain(hostname);
  if (!host) return null;
  let best: Rule | null = null;
  for (const r of rules) {
    if (!r.enabled) continue;
    if (host === r.domain || host.endsWith('.' + r.domain)) {
      if (!best || r.domain.length > best.domain.length) best = r;
    }
  }
  return best;
}
