import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [data-interactive-card], label[for], summary';
const NATIVE_PASSTHROUGH_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"], [contenteditable=""], [draggable="true"]';
const TEXT_CONTENT_SELECTOR =
  'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, code, td, th';
const DISABLED_SELECTOR = '[disabled], [aria-disabled="true"]';

export function FocusCursor() {
  const [enabled, setEnabled] = useState(false);
  const coreRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const check = () => {
      let prefEnabled = true;
      try {
        prefEnabled = localStorage.getItem('focusflow_custom_cursor') !== 'false';
      } catch {
        prefEnabled = true;
      }
      const appReducedMotion = document.documentElement.classList.contains('reduce-motion');
      setEnabled(
        fineHover.matches && !reducedMotion.matches && !appReducedMotion && prefEnabled,
      );
    };
    check();

    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    fineHover.addEventListener('change', check);
    reducedMotion.addEventListener('change', check);
    window.addEventListener('focusflow:cursor-preference', check);
    window.addEventListener('storage', check);
    return () => {
      observer.disconnect();
      fineHover.removeEventListener('change', check);
      reducedMotion.removeEventListener('change', check);
      window.removeEventListener('focusflow:cursor-preference', check);
      window.removeEventListener('storage', check);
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
    let nativeMode = false;
    let pressed = false;
    let rafId = 0;

    const applyVisuals = () => {
      const core = coreRef.current;
      const ring = ringRef.current;
      if (!core || !ring) return;

      const opacity = visible && !nativeMode ? '1' : '0';
      core.style.opacity = opacity;
      ring.style.opacity = opacity;

      const coreScale = pressed ? 0.78 : hovering ? 1.15 : 1;
      const ringScale = pressed ? 0.82 : hovering ? 1.38 : 1;

      core.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) rotate(45deg) scale(${coreScale})`;
      core.style.backgroundColor = hovering ? 'var(--gold)' : 'var(--foreground)';

      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
      ring.style.borderColor = hovering ? 'var(--gold)' : 'var(--foreground)';
      ring.style.backgroundColor = hovering ? 'var(--gold-soft)' : 'transparent';
    };

    const scheduleFrame = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      rafId = 0;
      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        ringX += dx * 0.3;
        ringY += dy * 0.3;
        applyVisuals();
        scheduleFrame();
      } else {
        ringX = mouseX;
        ringY = mouseY;
        applyVisuals();
      }
    };

    const updateModeFromTarget = (target: HTMLElement | null) => {
      const hasSelection = Boolean(window.getSelection()?.toString().trim());
      const isDisabled = Boolean(target?.closest(DISABLED_SELECTOR));
      const isPassthrough = Boolean(target?.closest(NATIVE_PASSTHROUGH_SELECTOR));
      const interactiveMatch = target?.closest(INTERACTIVE_SELECTOR);
      const isTextNode =
        !interactiveMatch && Boolean(target?.closest(TEXT_CONTENT_SELECTOR));

      nativeMode = hasSelection || isDisabled || isPassthrough || isTextNode;
      hovering = !nativeMode && Boolean(interactiveMatch);
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        ringX = mouseX;
        ringY = mouseY;
        visible = true;
      }
      updateModeFromTarget(e.target as HTMLElement | null);
      scheduleFrame();
    };

    const onMouseDown = (e: MouseEvent) => {
      pressed = true;
      updateModeFromTarget(e.target as HTMLElement | null);
      scheduleFrame();
    };

    const onMouseUp = () => {
      pressed = false;
      scheduleFrame();
    };

    const onMouseLeave = () => {
      visible = false;
      scheduleFrame();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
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
        className="fixed left-0 top-0 h-5 w-5 rounded-full border-[1.5px] transition-opacity duration-150 will-change-transform"
        style={{
          opacity: 0,
          boxShadow: '0 0 0 1px var(--background)',
        }}
      />
      <div
        ref={coreRef}
        className="fixed left-0 top-0 h-1.5 w-1.5 rounded-[1.5px] transition-opacity duration-150 will-change-transform"
        style={{
          opacity: 0,
          boxShadow: '0 0 0 1px var(--background)',
        }}
      />
    </div>
  );
}
