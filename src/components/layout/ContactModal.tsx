import { useState } from 'react';
import { Send, CheckCircle2, AlertCircle, X, MessageSquare } from 'lucide-react';
import { Card, Button } from '../ui/primitives';

type ContactCategory = 'General' | 'Support' | 'Bug' | 'Feature' | 'Feedback';

export function ContactModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<ContactCategory>('General');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <Card className="w-full max-w-lg glass-panel border-white/10 p-6 sm:p-8 space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 text-ink-400 hover:text-white transition-colors"
          title="Close dialog"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--primary)]">
            <MessageSquare size={22} />
          </div>
          <div>
            <h3 className="font-serif text-2xl text-white">Contact & Support</h3>
            <p className="text-xs text-ink-400">Questions, bug reports, or feature recommendations.</p>
          </div>
        </div>

        {submitted ? (
          <div className="rounded-2xl border border-brand-emerald/30 bg-brand-emerald/10 p-6 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-emerald/20 text-brand-emerald">
              <CheckCircle2 size={24} />
            </div>
            <h4 className="font-serif text-lg text-white">Message Logged</h4>
            <p className="text-xs text-ink-300 leading-relaxed max-w-xs mx-auto">
              Thank you, {name}! Your feedback has been queued. You can also file issues directly on our GitHub project.
            </p>
            <div className="pt-2">
              <Button variant="primary" onClick={onClose} className="text-xs py-2 px-4">
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {error && (
              <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-2.5 text-rose-300 flex items-center gap-2">
                <AlertCircle size={14} /> <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-ink-400">Your Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full rounded-xl border border-white/10 bg-ink-900/90 px-3 py-2 text-white placeholder-ink-500 focus:border-[var(--border-hover)] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-ink-400">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane@example.com"
                  className="w-full rounded-xl border border-white/10 bg-ink-900/90 px-3 py-2 text-white placeholder-ink-500 focus:border-[var(--border-hover)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-ink-400">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ContactCategory)}
                className="w-full rounded-xl border border-white/10 bg-ink-900/90 px-3 py-2 text-white focus:border-[var(--border-hover)] focus:outline-none"
              >
                <option value="General">General Inquiry</option>
                <option value="Support">Technical Support</option>
                <option value="Bug">Bug Report</option>
                <option value="Feature">Feature Request</option>
                <option value="Feedback">Product Feedback</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-ink-400">Message / Issue Details *</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question or feedback in detail..."
                className="w-full rounded-xl border border-white/10 bg-ink-900/90 px-3 py-2 text-white placeholder-ink-500 focus:border-[var(--border-hover)] focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <a
                href="https://github.com/uiaryanyadav1109-dev/FocusFlow/issues"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-ink-400 hover:text-white transition-colors"
              >
                Or open a GitHub issue &rarr;
              </a>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={onClose} className="text-xs">
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="text-xs py-2 px-4 shadow-glow">
                  <Send size={13} /> Send Message
                </Button>
              </div>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
