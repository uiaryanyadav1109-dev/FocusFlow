import { useState } from 'react';
import {
  CloudRain,
  Waves,
  Radio,
  Brain,
  Shield,
  Maximize2,
  ArrowRight,
  Headphones,
} from 'lucide-react';
import type { Session, Settings } from '../../types';
import { audioEngine, type SoundTrackId } from '../../services/audio';
import { Badge, Button, Card, cx } from '../ui/primitives';
import { ZenMode } from '../focus/ZenMode';

interface FocusEnvironmentCardProps {
  session: Session | null;
  settings: Settings;
  onOpenRules: () => void;
  onOpenAudio: () => void;
  onQuickStartForZen: () => void;
}

const ENV_TRACKS: { id: SoundTrackId; label: string; icon: typeof CloudRain; sub: string }[] = [
  { id: 'rain', label: 'Rain', icon: CloudRain, sub: 'Organic drops' },
  { id: 'waves', label: 'Ocean', icon: Waves, sub: 'Rhythmic surf' },
  { id: 'pink', label: 'Pink Noise', icon: Radio, sub: 'Acoustic mask' },
  { id: 'binaural', label: 'Binaural 40Hz', icon: Brain, sub: 'Gamma focus' },
];

export function FocusEnvironmentCard({
  session,
  settings,
  onOpenRules,
  onOpenAudio,
  onQuickStartForZen,
}: FocusEnvironmentCardProps) {
  const [activeTracks, setActiveTracks] = useState<SoundTrackId[]>(() => audioEngine.getActiveTracks());
  const [zenOpen, setZenOpen] = useState(false);

  const handleToggleTrack = (id: SoundTrackId) => {
    audioEngine.toggleTrack(id);
    setActiveTracks(audioEngine.getActiveTracks());
  };

  const activeRulesCount = settings.rules.filter((r) => r.enabled).length;
  const blockerEnabled = settings.masterBlockingEnabled !== false;

  return (
    <div className="space-y-4">
      {zenOpen && session && <ZenMode session={session} onClose={() => setZenOpen(false)} />}

      {/* Focus Environment Soundscapes & Zen */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Headphones size={16} className="text-[var(--primary)]" />
            <h3 className="font-serif text-lg text-[var(--foreground)]">Focus Environment</h3>
          </div>
          <button
            type="button"
            onClick={onOpenAudio}
            className="text-xs font-medium text-[var(--primary)] hover:underline"
          >
            Mixer &rarr;
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {ENV_TRACKS.map(({ id, label, icon: Icon, sub }) => {
            const active = activeTracks.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => handleToggleTrack(id)}
                className={cx(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all',
                  active
                    ? 'border-[var(--border-hover)] bg-[var(--accent-soft)] text-[var(--foreground)] shadow-sm'
                    : 'border-[var(--border)] bg-[var(--background-secondary)] text-[var(--foreground-secondary)] hover:border-[var(--border-hover)]',
                )}
              >
                <Icon
                  size={16}
                  className={cx('shrink-0', active ? 'text-[var(--primary)]' : 'text-[var(--muted)]')}
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{label}</div>
                  <div className="truncate text-[10px] text-ink-400">{sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        <Button
          variant="subtle"
          className="w-full text-xs"
          onClick={() => {
            if (session) {
              setZenOpen(true);
            } else {
              onQuickStartForZen();
            }
          }}
        >
          <Maximize2 size={14} className="text-[var(--primary)]" />
          {session ? 'Enter Zen Mode' : 'Launch 25m Zen Session'}
        </Button>
      </Card>

      {/* Distraction Blocker Status */}
      <Card className="p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-[var(--primary)]" />
            <h3 className="font-serif text-lg text-[var(--foreground)]">Website Blocker</h3>
          </div>
          <Badge tone={blockerEnabled ? 'emerald' : 'amber'}>
            {blockerEnabled ? 'Armed' : 'Paused'}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-ink-400">
          {activeRulesCount} distraction domain{activeRulesCount === 1 ? '' : 's'} configured with{' '}
          <span className="text-ink-200 font-medium">{settings.defaultSensitivity}</span> shielding.
        </p>
        <Button variant="subtle" className="w-full text-xs" onClick={onOpenRules}>
          Manage Blocker Rules <ArrowRight size={13} />
        </Button>
      </Card>
    </div>
  );
}
