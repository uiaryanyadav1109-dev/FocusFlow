import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [data-interactive-card], label[for], summary';
const TEXT_INPUT_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select, [contenteditable="true"]';

export function FocusCursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const check = () => {
      const prefEnabled =
        typeof localStorage === 'undefined' ||
        localStorage.getItem('focusflow_custom_cursor') !== 'false';
      setEnabled(finePointer.matches && !reducedMotion.matches && prefEnabled);
    };
    check();

    const onPrefChange = () => check();
    finePointer.addEventListener('change', check);
    reducedMotion.addEventListener('change', check);
    window.addEventListener('focusflow:cursor-preference', onPrefChange);
    window.addEventListener('storage', onPrefChange);
    return () => {
      finePointer.removeEventListener('change', check);
      reducedMotion.removeEventListener('change', check);
      window.removeEventListener('focusflow:cursor-preference', onPrefChange);
      window.removeEventListener('storage', onPrefChange);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove('ff-custom-cursor-active');
      return;
    }

    document.documentElement.classList.add('ff-custom-cursor-active');

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let hovering = false;
    let textMode = false;
    let pressed = false;
    let rafId = 0;

    const applyVisuals = () => {
      const dot = dotRef.current;
      const ring = ringRef.current;
      if (!dot || !ring) return;

      const opacity = visible && !textMode ? '1' : '0';
      dot.style.opacity = opacity;
      ring.style.opacity = opacity;

      const dotScale = pressed ? 0.8 : hovering ? 1.1 : 1;
      const ringScale = pressed ? 0.85 : hovering ? 1.25 : 1;

      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${dotScale})`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
      ring.style.backgroundColor = 'transparent';
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.28;
      ringY += (mouseY - ringY) * 0.28;
      applyVisuals();
      rafId = requestAnimationFrame(tick);
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        ringX = mouseX;
        ringY = mouseY;
        visible = true;
      }
      const target = e.target as HTMLElement | null;
      const hasSelection = Boolean(window.getSelection()?.toString().trim());
      textMode = hasSelection || Boolean(target?.closest(TEXT_INPUT_SELECTOR));
      hovering =
        !textMode &&
        Boolean(target?.closest(INTERACTIVE_SELECTOR)) &&
        !target?.closest('[disabled], [aria-disabled="true"]');
    };

    const onMouseDown = () => {
      pressed = true;
    };

    const onMouseUp = () => {
      pressed = false;
    };

    const onMouseLeave = () => {
      visible = false;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.documentElement.classList.remove('ff-custom-cursor-active');
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-4 w-4 rounded-full border border-[var(--primary)]/45 transition-opacity duration-150 will-change-transform"
        style={{ opacity: 0 }}
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-1 w-1 rounded-full bg-[var(--primary)] transition-opacity duration-150 will-change-transform"
        style={{ opacity: 0 }}
      />
    </div>
  );
}
