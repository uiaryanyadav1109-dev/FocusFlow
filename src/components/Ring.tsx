import type { ReactNode } from 'react';

export function Ring({
  progress,
  size = 230,
  stroke = 11,
  color = '#6366F1',
  children,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  const offset = c * (1 - p);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      {/* Subtle outer ambient ring */}
      <div
        className="absolute inset-2 rounded-full blur-2xl opacity-15 pointer-events-none transition-opacity duration-700"
        style={{ background: color }}
      />

      <svg
        width={size}
        height={size}
        className="-rotate-90 transform"
        role="img"
        aria-label={`${Math.round(p * 100)}% elapsed`}
      >
        <defs>
          <linearGradient id="focusFlowRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>

        {/* Background track (theme-aware) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={stroke}
        />

        {/* Dynamic active progress ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color === '#10B981' ? 'url(#focusFlowRingGradient)' : color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.5s ease',
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center select-none">
        {children}
      </div>
    </div>
  );
}
