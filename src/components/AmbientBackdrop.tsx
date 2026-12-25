import { useEffect, useRef } from 'react';

/**
 * Multi-layer low-cost obsidian background:
 * 1) Subtle architectural digital grid
 * 2) Drifting crimson/graphite ambient gradient waves (CSS compositor)
 * 3) Fine moving architectural light lines
 * 4) Minimalist canvas particle field (auto-paused when tab hidden or reduced-motion)
 */
export function AmbientBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile ? 16 : 38;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.06 - Math.random() * 0.16,
      alpha: 0.14 + Math.random() * 0.34,
      accent: i % 5 === 0,
    }));

    let paused = document.hidden;
    const onVisibility = () => {
      paused = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', resize);

    let lastFrame = 0;
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (paused || now - lastFrame < 32) return; // ~30fps ultra-low CPU budget
      lastFrame = now;

      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -6) {
          p.y = height + 6;
          p.x = Math.random() * width;
        }
        if (p.x < -6) p.x = width + 6;
        if (p.x > width + 6) p.x = -6;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.accent
          ? `rgba(125, 211, 252, ${p.alpha.toFixed(3)})`
          : `rgba(245, 245, 245, ${(p.alpha * 0.55).toFixed(3)})`;
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[#050505]"
      aria-hidden="true"
    >
      {/* Layer 1: Subtle architectural digital grid */}
      <div className="absolute inset-0 vc-grid-bg opacity-80" />

      {/* Layer 2: Restrained drifting crimson & obsidian ambient waves */}
      <div
        className="vc-wave-primary absolute -top-[18%] -left-[10%] w-[58vw] max-w-[780px] aspect-square rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(2, 132, 199, 0.24) 0%, rgba(125, 211, 252, 0.08) 38%, transparent 70%)',
        }}
      />
      <div
        className="vc-wave-secondary absolute top-[28%] -right-[14%] w-[52vw] max-w-[720px] aspect-square rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(125, 211, 252, 0.14) 0%, rgba(2, 132, 199, 0.06) 40%, transparent 72%)',
        }}
      />
      <div
        className="absolute bottom-[-16%] left-[22%] w-[60vw] max-w-[820px] h-[42vh] rounded-full opacity-35"
        style={{
          background:
            'radial-gradient(ellipse, rgba(2, 132, 199, 0.16) 0%, transparent 70%)',
        }}
      />

      {/* Layer 3: Fine drifting architectural light lines */}
      <div className="absolute top-[24%] left-0 right-0 h-px overflow-hidden">
        <div
          className="vc-scan-h h-full w-1/3"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.45), rgba(245, 245, 245, 0.22), transparent)',
          }}
        />
      </div>
      <div className="absolute top-[68%] left-0 right-0 h-px overflow-hidden">
        <div
          className="vc-scan-h h-full w-1/4"
          style={{
            animationDelay: '-8s',
            background:
              'linear-gradient(90deg, transparent, rgba(245, 245, 245, 0.18), rgba(2, 132, 199, 0.4), transparent)',
          }}
        />
      </div>
      <div className="hidden lg:block absolute top-0 bottom-0 left-[18%] w-px overflow-hidden">
        <div
          className="vc-scan-v w-full h-1/3"
          style={{
            background:
              'linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.12), transparent)',
          }}
        />
      </div>
      <div className="hidden lg:block absolute top-0 bottom-0 right-[20%] w-px overflow-hidden">
        <div
          className="vc-scan-v w-full h-1/3"
          style={{
            animationDelay: '-11s',
            background:
              'linear-gradient(180deg, transparent, rgba(125, 211, 252, 0.22), transparent)',
          }}
        />
      </div>

      {/* Layer 4: Minimal floating particle canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-90" />

      {/* Subtle depth vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 90% at 50% 45%, transparent 48%, rgba(5, 5, 5, 0.72) 100%)',
        }}
      />
    </div>
  );
}
