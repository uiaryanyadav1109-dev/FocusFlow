export const QUOTE_CATEGORIES = [
  'Focus',
  'Discipline',
  'Consistency',
  'Growth',
  'Resilience',
  'Creativity',
  'Learning',
  'Time',
  'Motivation',
] as const;

export type QuoteCategory = (typeof QUOTE_CATEGORIES)[number];

export interface MotivationalQuote {
  id: string;
  text: string;
  author: string;
  category: QuoteCategory;
}

export const MOTIVATIONAL_QUOTES: readonly MotivationalQuote[] = [
  {
    id: 'focus-01',
    text: 'The successful warrior is the average man, with laser-like focus.',
    author: 'Bruce Lee',
    category: 'Focus',
  },
  {
    id: 'focus-02',
    text: 'Concentrate all your thoughts upon the work at hand. The sun’s rays do not burn until brought to a focus.',
    author: 'Alexander Graham Bell',
    category: 'Focus',
  },
  {
    id: 'focus-03',
    text: 'To do two things at once is to do neither.',
    author: 'Publilius Syrus',
    category: 'Focus',
  },
  {
    id: 'focus-04',
    text: 'The art of being wise is the art of knowing what to overlook.',
    author: 'William James',
    category: 'Focus',
  },
  {
    id: 'discipline-01',
    text: 'You have power over your mind—not outside events. Realize this, and you will find strength.',
    author: 'Marcus Aurelius',
    category: 'Discipline',
  },
  {
    id: 'discipline-02',
    text: 'No man is free who is not master of himself.',
    author: 'Epictetus',
    category: 'Discipline',
  },
  {
    id: 'discipline-03',
    text: 'Self-control is the chief element in self-respect, and self-respect is the chief element in courage.',
    author: 'Thucydides',
    category: 'Discipline',
  },
  {
    id: 'discipline-04',
    text: 'First say to yourself what you would be; and then do what you have to do.',
    author: 'Epictetus',
    category: 'Discipline',
  },
  {
    id: 'consistency-01',
    text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    author: 'Will Durant',
    category: 'Consistency',
  },
  {
    id: 'consistency-02',
    text: 'It does not matter how slowly you go as long as you do not stop.',
    author: 'Confucius',
    category: 'Consistency',
  },
  {
    id: 'consistency-03',
    text: 'A journey of a thousand miles begins with a single step.',
    author: 'Lao Tzu',
    category: 'Consistency',
  },
  {
    id: 'consistency-04',
    text: 'Little by little, one travels far.',
    author: 'Anonymous',
    category: 'Consistency',
  },
  {
    id: 'growth-01',
    text: 'What you get by achieving your goals is not as important as what you become by achieving your goals.',
    author: 'Zig Ziglar',
    category: 'Growth',
  },
  {
    id: 'growth-02',
    text: 'Be not afraid of growing slowly; be afraid only of standing still.',
    author: 'Anonymous',
    category: 'Growth',
  },
  {
    id: 'growth-03',
    text: 'The only person you are destined to become is the person you decide to be.',
    author: 'Ralph Waldo Emerson',
    category: 'Growth',
  },
  {
    id: 'growth-04',
    text: 'Growth begins at the end of your comfort zone.',
    author: 'Anonymous',
    category: 'Growth',
  },
  {
    id: 'resilience-01',
    text: 'The impediment to action advances action. What stands in the way becomes the way.',
    author: 'Marcus Aurelius',
    category: 'Resilience',
  },
  {
    id: 'resilience-02',
    text: 'It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.',
    author: 'Seneca',
    category: 'Resilience',
  },
  {
    id: 'resilience-03',
    text: 'Do not judge me by my successes, judge me by how many times I fell down and got back up again.',
    author: 'Nelson Mandela',
    category: 'Resilience',
  },
  {
    id: 'resilience-04',
    text: 'Fall seven times, stand up eight.',
    author: 'Anonymous',
    category: 'Resilience',
  },
  {
    id: 'creativity-01',
    text: 'Simplicity is the ultimate sophistication.',
    author: 'Leonardo da Vinci',
    category: 'Creativity',
  },
  {
    id: 'creativity-02',
    text: 'Imagination is more important than knowledge. Knowledge is limited. Imagination encircles the world.',
    author: 'Albert Einstein',
    category: 'Creativity',
  },
  {
    id: 'creativity-03',
    text: 'Creativity takes courage.',
    author: 'Henri Matisse',
    category: 'Creativity',
  },
  {
    id: 'creativity-04',
    text: 'You can’t use up creativity. The more you use, the more you have.',
    author: 'Maya Angelou',
    category: 'Creativity',
  },
  {
    id: 'learning-01',
    text: 'Live as if you were to die tomorrow. Learn as if you were to live forever.',
    author: 'Mahatma Gandhi',
    category: 'Learning',
  },
  {
    id: 'learning-02',
    text: 'Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.',
    author: 'Marie Curie',
    category: 'Learning',
  },
  {
    id: 'learning-03',
    text: 'An investment in knowledge pays the best interest.',
    author: 'Benjamin Franklin',
    category: 'Learning',
  },
  {
    id: 'learning-04',
    text: 'Tell me and I forget, teach me and I may remember, involve me and I learn.',
    author: 'Xunzi',
    category: 'Learning',
  },
  {
    id: 'time-01',
    text: 'Lost time is never found again.',
    author: 'Benjamin Franklin',
    category: 'Time',
  },
  {
    id: 'time-02',
    text: 'It is not that we have a short time to live, but that we waste a lot of it.',
    author: 'Seneca',
    category: 'Time',
  },
  {
    id: 'time-03',
    text: 'The way we spend our days is, of course, the way we spend our lives.',
    author: 'Annie Dillard',
    category: 'Time',
  },
  {
    id: 'time-04',
    text: 'How we spend our hours defines what we build over years.',
    author: 'Anonymous',
    category: 'Time',
  },
  {
    id: 'motivation-01',
    text: 'Well begun is half done.',
    author: 'Aristotle',
    category: 'Motivation',
  },
  {
    id: 'motivation-02',
    text: 'Action is the foundational key to all success.',
    author: 'Pablo Picasso',
    category: 'Motivation',
  },
  {
    id: 'motivation-03',
    text: 'Start where you are. Use what you have. Do what you can.',
    author: 'Arthur Ashe',
    category: 'Motivation',
  },
  {
    id: 'motivation-04',
    text: 'Do what you can, with what you have, where you are.',
    author: 'Theodore Roosevelt',
    category: 'Motivation',
  },
];

/**
 * Returns local calendar date key in YYYY-MM-DD format so the daily quote
 * stays consistent for the user's entire local day.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Deterministic FNV-1a hash of the date key to select a stable Quote of the Day.
 */
function hashDateKey(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getDailyQuote(date: Date = new Date()): MotivationalQuote {
  const dateKey = getLocalDateKey(date);
  const idx = hashDateKey(dateKey) % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[idx];
}

export function formatQuoteForCopy(quote: MotivationalQuote): string {
  return `"${quote.text}" — ${quote.author}`;
}
