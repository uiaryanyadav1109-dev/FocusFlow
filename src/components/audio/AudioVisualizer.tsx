import { useEffect, useRef } from 'react';
import { audioEngine } from '../../services/audio';

interface AudioVisualizerProps {
  compact?: boolean;
  barCount?: number;
  height?: number;
}

export function AudioVisualizer({ compact = false, barCount = 18, height = 36 }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Check reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animId: number;
    let alive = true;

    const render = () => {
      if (!alive) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const analyser = audioEngine.getAnalyser();
      if (!analyser || !audioEngine.isPlaying()) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Paint flat idle baseline
        ctx.fillStyle = '#1E293B';
        const barWidth = canvas.width / barCount;
        for (let i = 0; i < barCount; i++) {
          ctx.fillRect(i * barWidth + 1, canvas.height - 2, barWidth - 2, 2);
        }
        return;
      }

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const step = Math.max(1, Math.floor(bufferLength / barCount));
      const barWidth = canvas.width / barCount;

      for (let i = 0; i < barCount; i++) {
        const val = dataArray[i * step] || 0;
        const pct = val / 255;
        const barHeight = Math.max(2, pct * (canvas.height - 4));
        const x = i * barWidth + 1;
        const y = canvas.height - barHeight;

        // Gradient from Focus Emerald to subtle Teal
        ctx.fillStyle = pct > 0.4 ? '#34D399' : '#10B981';
        ctx.fillRect(x, y, barWidth - 2, barHeight);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    const unsub = audioEngine.subscribe(() => {
      if (alive) {
        cancelAnimationFrame(animId);
        animId = requestAnimationFrame(render);
      }
    });

    return () => {
      alive = false;
      cancelAnimationFrame(animId);
      unsub();
    };
  }, [barCount]);

  return (
    <div className="w-full flex items-center justify-center py-1">
      <canvas
        ref={canvasRef}
        width={compact ? 160 : 300}
        height={height}
        className="w-full max-w-[320px] rounded opacity-90 transition-opacity"
      />
    </div>
  );
}
