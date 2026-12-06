import { useMemo, useState } from 'react';
import {
  Bot,
  MessageSquare,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type {
  CoachFeedback,
  RecoveryEvent,
  RitualCompletion,
  SessionRecord,
  Settings,
  TaskItem,
} from '../../types';
import {
  askProductivityCoach,
  generateRuleBasedCoachRecommendations,
} from '../../shared/coach';
import { Button, Card, cx } from '../ui/primitives';

interface ProductivityCoachProps {
  history: SessionRecord[];
  tasks: TaskItem[];
  settings: Settings;
  recoveryEvents: RecoveryEvent[];
  ritualHistory: RitualCompletion[];
  feedbackList: CoachFeedback[];
  onSaveFeedback: (fb: CoachFeedback) => void;
}

const STARTER_QUESTIONS = [
  'How should I adjust my break timing?',
  'What should I do with unfinished tasks?',
  'Is my daily focus goal realistic?',
  'How are my distraction recovery trends?',
];

export function ProductivityCoach({
  history,
  tasks,
  settings,
  recoveryEvents,
  ritualHistory,
  feedbackList,
  onSaveFeedback,
}: ProductivityCoachProps) {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<
    { id: string; role: 'user' | 'coach'; text: string; source?: string }[]
  >([]);

  const ctx = useMemo(
    () => ({ history, tasks, settings, recoveryEvents, ritualHistory }),
    [history, tasks, settings, recoveryEvents, ritualHistory],
  );

  const recommendations = useMemo(
    () => generateRuleBasedCoachRecommendations(ctx),
    [ctx],
  );

  const handleAsk = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q || asking) return;
    setAsking(true);
    if (!promptText) setQuestion('');

    const userMsg = { id: `u-${Date.now()}`, role: 'user' as const, text: q };
    setMessages((prev) => [...prev, userMsg]);

    const res = await askProductivityCoach(q, ctx);
    setMessages((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        role: 'coach',
        text: res.answer,
        source: res.source === 'server-ai' ? 'Server AI' : 'Rule-based Analysis',
      },
    ]);
    setAsking(false);
  };

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header */}
      <Card className="p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
          <Bot size={15} /> Personal Productivity Coach
        </div>
        <h2 className="font-serif text-2xl text-[var(--foreground)]">
          Evidence-Based Coaching from Your Activity
        </h2>
        <p className="text-xs text-[var(--foreground-secondary)]">
          Every recommendation explains the exact local data behind it. No fabricated metrics, no pressure, and no clinical claims.
        </p>
      </Card>

      {/* Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => {
          const fb = feedbackList.find((f) => f.recommendationId === rec.id);
          return (
            <Card key={rec.id} className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--primary)]">
                    {rec.category}
                  </span>
                  <Sparkles size={13} className="text-[var(--primary)]" />
                </div>
                <h3 className="font-serif text-lg text-[var(--foreground)]">{rec.title}</h3>
                <p className="text-xs leading-relaxed text-[var(--foreground-secondary)]">
                  {rec.message}
                </p>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-2.5 text-[11px] text-[var(--muted)]">
                  <strong>Why:</strong> {rec.reasoning}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-[11px] text-[var(--muted)]">
                <span>Was this helpful?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Mark recommendation helpful"
                    onClick={() =>
                      onSaveFeedback({
                        id: `fb-${Date.now()}`,
                        recommendationId: rec.id,
                        helpful: true,
                        timestamp: Date.now(),
                      })
                    }
                    className={cx(
                      'rounded-lg border p-1.5 transition-colors',
                      fb?.helpful === true
                        ? 'border-[var(--primary)] bg-[var(--accent-soft)] text-[var(--primary)]'
                        : 'border-[var(--border)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <ThumbsUp size={12} />
                  </button>
                  <button
                    type="button"
                    aria-label="Mark recommendation not helpful"
                    onClick={() =>
                      onSaveFeedback({
                        id: `fb-${Date.now()}`,
                        recommendationId: rec.id,
                        helpful: false,
                        timestamp: Date.now(),
                      })
                    }
                    className={cx(
                      'rounded-lg border p-1.5 transition-colors',
                      fb?.helpful === false
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                        : 'border-[var(--border)] hover:text-[var(--foreground)]',
                    )}
                  >
                    <ThumbsDown size={12} />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Conversational Coach Q&A */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
          <MessageSquare size={14} /> Ask Your Productivity Coach
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STARTER_QUESTIONS.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => void handleAsk(sq)}
              className="rounded-full border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1 text-[11px] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--foreground)]"
            >
              {sq}
            </button>
          ))}
        </div>

        {messages.length > 0 && (
          <div className="space-y-2.5 max-h-64 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cx(
                  'rounded-xl px-3.5 py-2.5 text-xs leading-relaxed',
                  m.role === 'user'
                    ? 'ml-auto max-w-[85%] bg-[var(--accent-soft)] text-[var(--foreground)]'
                    : 'mr-auto max-w-[90%] border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]',
                )}
              >
                <div>{m.text}</div>
                {m.source && (
                  <div className="mt-1 text-[10px] text-[var(--muted)]">{m.source}</div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleAsk()}
            placeholder="Ask about your focus rhythm, breaks, tasks, or goals..."
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
          />
          <Button
            variant="primary"
            disabled={!question.trim() || asking}
            onClick={() => void handleAsk()}
            className="px-4 py-2 text-xs"
          >
            <Send size={13} /> Ask
          </Button>
        </div>
      </Card>
    </div>
  );
}
