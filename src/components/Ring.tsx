import type { ReactNode } from 'react';

export function Ring({
  progress,
  size = 230,
  stroke = 11,
  color = '#10B981',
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
      {/* Outer ambient glow ring */}
      <div
        className="absolute inset-0 rounded-full blur-2xl opacity-25 pointer-events-none transition-opacity duration-1000"
        style={{ background: color }}
      />

      <svg
        width={size}
        height={size}
        className="-rotate-90 transform drop-shadow-md"
        role="img"
        aria-label={`${Math.round(p * 100)}% elapsed`}
      >
        <defs>
          <linearGradient id="focusFlowRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="50%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>

        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255, 255, 255, 0.06)"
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
