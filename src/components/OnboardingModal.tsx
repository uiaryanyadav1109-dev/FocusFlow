import { useState } from 'react';
import {
  Sparkles,
  Shield,
  Headphones,
  CheckSquare,
  ArrowRight,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Card, Button } from './ui';
import { BrandLogo } from './BrandLogo';

export function OnboardingModal({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: 'Welcome to FocusFlow',
      subtitle: 'The privacy-first focus workspace & distraction shielding environment.',
      icon: Sparkles,
      content: (
        <div className="space-y-3 text-xs text-ink-300 leading-relaxed">
          <div className="flex items-center gap-3 pb-1">
            <BrandLogo size="lg" showText={false} interactive={false} />
            <p>
              FocusFlow is designed to protect your attention during deep intellectual work.
              Everything is stored locally on your machine with zero tracking or telemetry.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <div className="rounded-xl border border-ink-800 bg-ink-950 p-3">
              <span className="font-semibold text-ink-100 block mb-1">Local-First</span>
              Runs completely offline using high-capacity IndexedDB storage.
            </div>
            <div className="rounded-xl border border-ink-800 bg-ink-950 p-3">
              <span className="font-semibold text-ink-100 block mb-1">Dual Experience</span>
              Available as a rich full-page web app and a paired Chrome Extension.
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Intelligent Distraction Shielding',
      subtitle: 'Gentle, moderate, or strict interventions when opening distracting domains.',
      icon: Shield,
      content: (
        <div className="space-y-3 text-xs text-ink-300 leading-relaxed">
          <p>
            When you enter an active focus session, FocusFlow monitors configured distraction domains
            (like social media and algorithmic feeds) and intervenes before mindless browsing takes over.
          </p>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-amber-200">
            <strong>Important:</strong> Deep browser-level domain blocking is enforced seamlessly via
            the companion FocusFlow Chrome Extension (Manifest V3). The web workspace manages your blocklists and profiles.
          </div>
        </div>
      ),
    },
    {
      title: 'Procedural Multi-Track Sound Mixer',
      subtitle: 'Synthesized offline background soundscapes tailored for cognitive flow.',
      icon: Headphones,
      content: (
        <div className="space-y-3 text-xs text-ink-300 leading-relaxed">
          <p>
            Mix synthesized rain, ocean surf, pink noise, brown noise, and 40Hz gamma binaural beats
            simultaneously with independent volume controls and anti-clipping dynamics compression.
          </p>
          <div className="rounded-xl border border-focus/20 bg-focus/5 p-3 text-focus">
            All audio is generated dynamically in your browser via the Web Audio API—no heavy streaming or audio downloads required.
          </div>
        </div>
      ),
    },
    {
      title: 'Tasks, Daily Planning & Progress',
      subtitle: 'Plan your day into actionable focus blocks and watch your consistency grow.',
      icon: CheckSquare,
      content: (
        <div className="space-y-3 text-xs text-ink-300 leading-relaxed">
          <p>
            Break down ambitious projects into micro-tasks, park distracting thoughts into the session
            scratchpad without losing your train of thought, and track your focus consistency on the 10-week activity map.
          </p>
          <div className="flex items-center gap-2 text-ink-100 font-medium pt-1">
            <CheckCircle2 size={16} className="text-focus" /> You are ready to enter your first focus session.
          </div>
        </div>
      ),
    },
  ];

  const current = steps[step];
  const Icon = current.icon;

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      localStorage.setItem('focusflow_onboarding_completed', 'true');
      onComplete();
    }
  };

  const handleSkip = () => {
    localStorage.setItem('focusflow_onboarding_completed', 'true');
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <Card className="w-full max-w-lg p-6 space-y-5 border-focus/30 bg-ink-900 shadow-2xl relative">
        <button
          type="button"
          onClick={handleSkip}
          className="absolute right-4 top-4 p-1.5 text-ink-400 hover:text-ink-100 transition-colors"
          title="Skip onboarding"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-focus/15 text-focus">
            <Icon size={22} />
          </div>
          <div>
            <h3 className="font-serif text-lg text-ink-100">{current.title}</h3>
            <p className="text-xs text-ink-400">{current.subtitle}</p>
          </div>
        </div>

        <div className="min-h-[140px]">{current.content}</div>

        <div className="flex items-center justify-between pt-4 border-t border-ink-800">
          <div className="flex gap-1.5">
            {steps.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? 'w-6 bg-focus' : 'w-1.5 bg-ink-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={handleSkip} className="text-xs text-ink-400">
              Skip
            </Button>
            <Button variant="primary" onClick={handleNext} className="text-xs">
              {step === steps.length - 1 ? 'Get Started' : 'Next'} <ArrowRight size={13} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
