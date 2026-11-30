import { useState, useEffect, useRef } from 'react';
import { Brain, Check } from 'lucide-react';
import { send } from '../shared/client';

export function Scratchpad({ initialText = '' }: { initialText?: string }) {
  const [text, setText] = useState(initialText);
  const [saved, setSaved] = useState(false);
  const debounceTimer = useRef<number | null>(null);

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  function handleChange(val: string) {
    setText(val);
    setSaved(false);

    if (debounceTimer.current) {
      window.clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = window.setTimeout(async () => {
      await send({ type: 'UPDATE_SCRATCHPAD', text: val });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, 600);
  }

  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-900/90 p-4 backdrop-blur-sm">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-300">
          <Brain size={14} className="text-nudge" />
          <span>Distraction Parking Lot</span>
        </div>
        {saved && (
          <span className="flex items-center gap-1 text-[11px] text-focus">
            <Check size={12} /> Saved
          </span>
        )}
      </div>
      <p className="mb-2 text-xs text-ink-400">
        Got a random impulse (&ldquo;look up flights&rdquo;, &ldquo;reply to Alex&rdquo;)? Jot it here so your brain lets go of it until you finish.
      </p>
      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Type random thoughts or to-dos here..."
        rows={3}
        className="w-full rounded-xl border border-ink-700 bg-ink-800/80 p-3 text-xs text-ink-100 placeholder:text-ink-500 focus:border-nudge/50 focus:outline-none resize-none"
      />
    </div>
  );
}
