import { useEffect, useRef } from 'react';

/**
 * Refined precision ring + crimson dot cursor for fine-pointer desktop devices.
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isFine = window.matchMedia('(pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFine || prefersReduced) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return;

    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let visible = false;
    let hovering = false;
    let pressed = false;
    let rafId = 0;

    const isInteractive = (el: EventTarget | null): boolean => {
      if (!(el instanceof Element)) return false;
      return Boolean(el.closest('button, a, input, select, textarea, [role="button"], label'));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        rx = mx;
        ry = my;
        ring.style.opacity = '1';
        dot.style.opacity = '1';
      }
      hovering = isInteractive(e.target);
    };

    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
    };
    const onLeave = () => {
      visible = false;
      ring.style.opacity = '0';
      dot.style.opacity = '0';
    };

    const render = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;

      const ringScale = pressed ? 0.8 : hovering ? 1.55 : 1;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${ringScale})`;
      ring.style.borderColor = hovering
        ? 'rgba(125, 211, 252, 0.72)'
        : 'rgba(226, 232, 240, 0.34)';
      ring.style.backgroundColor = hovering ? 'rgba(125, 211, 252, 0.09)' : 'transparent';

      const dotScale = pressed ? 1.4 : hovering ? 0.55 : 1;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%) scale(${dotScale})`;

      rafId = requestAnimationFrame(render);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div className="vc-custom-cursor pointer-events-none fixed inset-0 z-[90]" aria-hidden="true">
      <div
        ref={ringRef}
        className="fixed top-0 left-0 w-7 h-7 rounded-full border border-white/30 opacity-0 transition-[opacity,border-color,background-color] duration-150 will-change-transform"
      />
      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full bg-[#7DD3FC] opacity-0 transition-opacity duration-150 will-change-transform"
      />
    </div>
  );
}
