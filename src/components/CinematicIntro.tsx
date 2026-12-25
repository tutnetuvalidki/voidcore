import { useEffect, useRef, useState } from 'react';

interface CinematicIntroProps {
  onComplete: () => void;
  shortMode?: boolean;
}

interface GlassShard {
  points: { x: number; y: number }[];
  cx: number;
  cy: number;
  // Ambient arrival offset (from black screen -> glass shards appear)
  spawnX: number;
  spawnY: number;
  spawnRot: number;
  // Explosion velocity (realistic shatter scatter)
  vx: number;
  vy: number;
  vz: number;
  rotSpeed: number;
  tiltSpeed: number;
  shade: number;
  specular: number;
  isCore: boolean;
  delay: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  accent: boolean;
}

/**
 * 7-stage cinematic VOIDCORE intro preserving the exact hexagonal V logo identity:
 * 1. Pure black screen (#050505)
 * 2. Translucent glass fragments materialize in darkness
 * 3. Assembled logo flashes with fine crimson fault lines & fractures
 * 4. Shards shatter and scatter outward with realistic depth & drag
 * 5. Shards suspend briefly, then magnetically curve back and fuse together
 * 6. Logo smoothly glides upward into final central showcase position
 * 7. "VOIDCORE" + "BEYOND CODE. BEYOND LIMITS." emerges with crisp tracking
 */
export function CinematicIntro({ onComplete, shortMode = false }: CinematicIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [phaseLabel, setPhaseLabel] = useState<'forming' | 'shatter' | 'reassemble' | 'reveal' | 'done'>('forming');

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPhaseLabel('done');
    onComplete();
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const t = window.setTimeout(finish, 400);
      return () => window.clearTimeout(t);
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      finish();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      finish();
      return;
    }

    const isMobile = window.innerWidth < 768;
    const totalDuration = shortMode ? 1900 : isMobile ? 3500 : 4900;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    // Exact hexagonal silhouette matching VoidcoreLogo
    const scale = Math.min(window.innerWidth, window.innerHeight) * (isMobile ? 0.165 : 0.175);
    const hexPts: { x: number; y: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      hexPts.push({ x: Math.cos(a) * scale, y: Math.sin(a) * scale });
    }

    // Faceted glass shards covering the emblem
    const shards: GlassShard[] = [];
    const ringCount = isMobile ? 2 : 3;
    for (let i = 0; i < 6; i++) {
      const a = hexPts[i];
      const b = hexPts[(i + 1) % 6];
      for (let r = 0; r < ringCount; r++) {
        const t0 = r / ringCount;
        const t1 = (r + 1) / ringCount;
        const p0 = { x: a.x * t0, y: a.y * t0 };
        const p1 = { x: b.x * t0, y: b.y * t0 };
        const p2 = { x: b.x * t1, y: b.y * t1 };
        const p3 = { x: a.x * t1, y: a.y * t1 };
        const subTris =
          r === 0
            ? [[p0, p2, p3]]
            : [
                [p0, p1, p2],
                [p0, p2, p3],
              ];
        for (let s = 0; s < subTris.length; s++) {
          const pts = subTris[s];
          const cx = pts.reduce((acc, pt) => acc + pt.x, 0) / pts.length;
          const cy = pts.reduce((acc, pt) => acc + pt.y, 0) / pts.length;
          const outAngle = Math.atan2(cy, cx) + Math.sin(i * 2.9 + r * 1.6 + s * 1.1) * 0.34;
          const radialNorm = Math.hypot(cx, cy) / scale;
          const launchSpeed = (1.15 + radialNorm * 1.95) * scale * (isMobile ? 0.95 : 1.55);

          const spawnAngle = outAngle + (s % 2 === 0 ? 0.45 : -0.45);
          const spawnDist = scale * (0.9 + Math.random() * 1.4);

          shards.push({
            points: pts.map((pt) => ({ x: pt.x - cx, y: pt.y - cy })),
            cx,
            cy,
            spawnX: Math.cos(spawnAngle) * spawnDist,
            spawnY: Math.sin(spawnAngle) * spawnDist,
            spawnRot: (Math.random() - 0.5) * 2.8,
            vx: Math.cos(outAngle) * launchSpeed,
            vy: Math.sin(outAngle) * launchSpeed,
            vz: 0.35 + Math.random() * 1.35,
            rotSpeed: (Math.random() - 0.5) * 5.2,
            tiltSpeed: (Math.random() - 0.5) * 3.4,
            shade: 0.45 + Math.random() * 0.55,
            specular: Math.random(),
            isCore: r === 0,
            delay: i * 0.012 + r * 0.014,
          });
        }
      }
    }

    // Fine glass micro-dust sparks released on shatter
    const sparks: Spark[] = Array.from({ length: isMobile ? 22 : 44 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = scale * (0.7 + Math.random() * 2.6);
      return {
        x: Math.cos(ang) * scale * 0.16,
        y: Math.sin(ang) * scale * 0.16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 0.9 + Math.random() * 2.1,
        life: 0.55 + Math.random() * 0.45,
        accent: i % 3 === 0,
      };
    });

    const crackAngles = [0.24, 0.98, 1.82, 2.58, 3.36, 4.18, 5.12, 5.76];
    const startTime = performance.now();
    let rafId = 0;

    const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
    const easeOutExpo = (x: number) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
    const easeInOutQuart = (x: number) =>
      x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / totalDuration);

      const vw = canvas.width / dpr;
      const vh = canvas.height / dpr;
      const ox = vw / 2;
      const oy = vh / 2 - (isMobile ? 10 : 14);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Stage 1: Deep #050505 obsidian canvas
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, vw, vh);

      // Subtle architectural grid fading in gently
      const gridAlpha = shortMode ? 0.03 : Math.min(0.055, p * 0.12) * (p > 0.92 ? (1 - p) / 0.08 : 1);
      if (gridAlpha > 0.005) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${gridAlpha.toFixed(3)})`;
        ctx.lineWidth = 0.6;
        const step = isMobile ? 48 : 64;
        ctx.beginPath();
        for (let x = ox % step; x < vw; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, vh);
        }
        for (let y = oy % step; y < vh; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(vw, y);
        }
        ctx.stroke();
      }

      // Controlled atmospheric crimson halo (#7DD3FC / #0284C7)
      const haloIntensity = shortMode
        ? Math.sin(p * Math.PI) * 0.16
        : p < 0.16
        ? p * 0.7
        : p < 0.34
        ? 0.11 + (p - 0.16) * 0.85
        : p < 0.68
        ? 0.22 * (1 - (p - 0.34) * 0.45)
        : 0.18 * (1 - (p - 0.68) / 0.32);

      const halo = ctx.createRadialGradient(ox, oy, 6, ox, oy, Math.max(vw, vh) * 0.44);
      halo.addColorStop(0, `rgba(125, 211, 252, ${Math.max(0, haloIntensity).toFixed(3)})`);
      halo.addColorStop(0.45, `rgba(2, 132, 199, ${(Math.max(0, haloIntensity) * 0.36).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(5, 5, 5, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, vw, vh);

      // Compute timeline parameters
      let converge = 1; // 0 = dispersed glass spawn, 1 = assembled logo
      let crackProgress = 0;
      let scatter = 0; // 0 = fused, 1 = exploded
      let sparkProgress = 0;
      let flashAlpha = 0;
      let glideY = 0;
      let textAlpha = 0;
      let logoAlpha = 1;

      if (shortMode) {
        converge = easeOutExpo(Math.min(1, p / 0.34));
        logoAlpha = easeOutCubic(Math.min(1, p / 0.25));
        scatter = p > 0.32 && p < 0.64 ? Math.sin(((p - 0.32) / 0.32) * Math.PI) * 0.14 : 0;
        textAlpha = p > 0.46 ? easeOutCubic(Math.min(1, (p - 0.46) / 0.28)) : 0;
        glideY = p > 0.42 ? -easeOutCubic(Math.min(1, (p - 0.42) / 0.34)) * (isMobile ? 28 : 40) : 0;
        if (p > 0.85) {
          const out = (p - 0.85) / 0.15;
          logoAlpha *= 1 - out;
          textAlpha *= 1 - out;
        }
      } else if (p < 0.2) {
        // Stage 2: Glass fragments appear from black and converge into logo
        const t = p / 0.2;
        converge = easeOutExpo(t);
        logoAlpha = easeOutCubic(Math.min(1, t * 1.4));
        setPhaseLabel((prev) => (prev === 'forming' ? prev : 'forming'));
      } else if (p < 0.32) {
        // Stage 3: Stress fractures ignite across the emblem
        converge = 1;
        crackProgress = easeOutCubic((p - 0.2) / 0.12);
      } else if (p < 0.5) {
        // Stage 4: Shatter & realistic outward scatter with drag
        converge = 1;
        const t = (p - 0.32) / 0.18;
        scatter = easeOutCubic(t);
        sparkProgress = t;
        flashAlpha = t < 0.18 ? (1 - t / 0.18) * 0.28 : 0;
        setPhaseLabel((prev) => (prev === 'shatter' ? prev : 'shatter'));
      } else if (p < 0.58) {
        // Suspended zero-G moment
        converge = 1;
        const t = (p - 0.5) / 0.08;
        scatter = 1 + t * 0.12;
        sparkProgress = 1;
      } else if (p < 0.74) {
        // Stage 5: Shards curve magnetically back and reassemble
        converge = 1;
        const t = easeInOutQuart((p - 0.58) / 0.16);
        scatter = (1 - t) * 1.12;
        if (t > 0.9) flashAlpha = ((t - 0.9) / 0.1) * 0.26;
        setPhaseLabel((prev) => (prev === 'reassemble' ? prev : 'reassemble'));
      } else if (p < 0.86) {
        // Stage 6: Logo glides smoothly to central showcase position
        converge = 1;
        scatter = 0;
        const t = easeInOutQuart((p - 0.74) / 0.12);
        glideY = -t * (isMobile ? 34 : 48);
        flashAlpha = Math.max(0, 0.26 * (1 - t * 2.2));
        textAlpha = Math.max(0, (t - 0.25) / 0.75);
        setPhaseLabel((prev) => (prev === 'reveal' ? prev : 'reveal'));
      } else {
        // Stage 7: Hold wordmark + BEYOND CODE. BEYOND LIMITS., then clean dissolve
        converge = 1;
        scatter = 0;
        glideY = -(isMobile ? 34 : 48);
        textAlpha = 1;
        if (p > 0.93) {
          const out = (p - 0.93) / 0.07;
          logoAlpha = 1 - out;
          textAlpha = 1 - out;
        }
      }

      // Subtle architectural target arcs
      if (!shortMode && p > 0.12 && p < 0.88) {
        const arcAlpha = Math.sin(((p - 0.12) / 0.76) * Math.PI) * 0.28;
        const radius = scale * (1.28 + scatter * 0.24);
        ctx.strokeStyle = `rgba(245, 245, 245, ${(arcAlpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(ox, oy + glideY, radius, p * 2.2, p * 2.2 + Math.PI * 0.65);
        ctx.stroke();

        ctx.strokeStyle = `rgba(125, 211, 252, ${arcAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ox, oy + glideY, radius * 1.11, -p * 1.9, -p * 1.9 + Math.PI * 0.42);
        ctx.stroke();
      }

      // Micro fracture shake just before shatter
      const shakeX =
        !shortMode && crackProgress > 0 && scatter === 0
          ? Math.sin(elapsed * 0.14) * crackProgress * 2.8
          : 0;
      const shakeY =
        !shortMode && crackProgress > 0 && scatter === 0
          ? Math.cos(elapsed * 0.17) * crackProgress * 2.1
          : 0;

      // Render glass shards
      ctx.save();
      ctx.globalAlpha = logoAlpha;
      for (const s of shards) {
        const localScatter = Math.max(0, scatter - s.delay * (scatter > 0 ? 0.42 : 0));
        const invConverge = 1 - converge;
        const depthScale = 1 + localScatter * (s.vz * 0.3) + invConverge * 0.28;

        const tx = ox + shakeX + s.cx + s.spawnX * invConverge + s.vx * localScatter;
        const ty = oy + shakeY + glideY + s.cy + s.spawnY * invConverge + s.vy * localScatter;
        const rot = s.spawnRot * invConverge + localScatter * s.rotSpeed;
        const tilt = Math.cos(localScatter * s.tiltSpeed + invConverge * 1.4);

        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(rot);
        ctx.scale(depthScale, depthScale * Math.max(0.24, Math.abs(tilt)));

        ctx.beginPath();
        s.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();

        if (s.isCore) {
          const rVal = Math.round(160 + s.shade * 70);
          ctx.fillStyle = `rgba(${rVal}, 12, 34, ${(0.55 + (1 - Math.min(1, localScatter)) * 0.38).toFixed(3)})`;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
        } else {
          const base = Math.round(18 + s.shade * 52 + (localScatter + invConverge) * 32);
          const alpha = localScatter > 0.05 || invConverge > 0.05 ? 0.72 + s.specular * 0.2 : 0.92;
          ctx.fillStyle = `rgba(${base}, ${base + 2}, ${base + 8}, ${alpha.toFixed(3)})`;
          ctx.strokeStyle =
            localScatter > 0.06 || invConverge > 0.06
              ? `rgba(245, 245, 245, ${(0.35 + s.specular * 0.35).toFixed(3)})`
              : 'rgba(255, 255, 255, 0.14)';
        }
        ctx.lineWidth = localScatter > 0.06 || invConverge > 0.06 ? 1.1 : 0.65;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Shatter sparks
      if (sparkProgress > 0 && sparkProgress < 1 && scatter > 0.08) {
        const sparkFade = Math.sin(sparkProgress * Math.PI);
        ctx.save();
        for (const sp of sparks) {
          const sx = ox + sp.x + sp.vx * sparkProgress;
          const sy = oy + glideY + sp.y + sp.vy * sparkProgress;
          ctx.fillStyle = sp.accent
            ? `rgba(125, 211, 252, ${(sparkFade * 0.85 * sp.life).toFixed(3)})`
            : `rgba(245, 245, 245, ${(sparkFade * 0.65 * sp.life).toFixed(3)})`;
          ctx.fillRect(sx - sp.size / 2, sy - sp.size / 2, sp.size, sp.size);
        }
        ctx.restore();
      }

      // Crisp metallic VOIDCORE emblem when assembled
      const emblemIntegrity = Math.max(0, Math.min(1, (converge - 0.55) / 0.45)) * Math.max(0, 1 - scatter * 3.8);
      if (emblemIntegrity > 0.03) {
        ctx.save();
        ctx.translate(ox + shakeX, oy + shakeY + glideY);
        ctx.globalAlpha = logoAlpha * emblemIntegrity;

        // Outer metallic hex border
        ctx.beginPath();
        hexPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.closePath();
        ctx.fillStyle = 'rgba(11, 11, 14, 0.88)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 245, 245, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Subtle inner rim
        ctx.beginPath();
        hexPts.forEach((pt, idx) =>
          idx === 0 ? ctx.moveTo(pt.x * 0.84, pt.y * 0.84) : ctx.lineTo(pt.x * 0.84, pt.y * 0.84)
        );
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Iconic metallic V mark (unchanged identity)
        const vs = scale * 0.48;
        ctx.beginPath();
        ctx.moveTo(-vs, -vs * 0.58);
        ctx.lineTo(0, vs * 0.95);
        ctx.lineTo(vs, -vs * 0.58);
        ctx.lineTo(vs * 0.56, -vs * 0.58);
        ctx.lineTo(0, vs * 0.34);
        ctx.lineTo(-vs * 0.56, -vs * 0.58);
        ctx.closePath();
        const vGrad = ctx.createLinearGradient(-vs, -vs * 0.6, vs, vs);
        vGrad.addColorStop(0, '#FFFFFF');
        vGrad.addColorStop(0.55, '#B5B5C0');
        vGrad.addColorStop(1, '#5A5A66');
        ctx.fillStyle = vGrad;
        ctx.fill();

        // Crimson diamond core (#7DD3FC -> #0284C7)
        ctx.beginPath();
        ctx.moveTo(0, -vs * 0.9);
        ctx.lineTo(vs * 0.24, -vs * 0.44);
        ctx.lineTo(0, -vs * 0.06);
        ctx.lineTo(-vs * 0.24, -vs * 0.44);
        ctx.closePath();
        const coreGrad = ctx.createLinearGradient(0, -vs * 0.9, 0, -vs * 0.06);
        coreGrad.addColorStop(0, '#E0F2FE');
        coreGrad.addColorStop(0.55, '#7DD3FC');
        coreGrad.addColorStop(1, '#0284C7');
        ctx.fillStyle = coreGrad;
        ctx.fill();

        // Crimson fracture lines right before shatter
        if (crackProgress > 0 && scatter === 0) {
          ctx.strokeStyle = `rgba(125, 211, 252, ${(0.45 + crackProgress * 0.55).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          for (const ca of crackAngles) {
            const len = scale * crackProgress * 0.98;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ca + 0.09) * len * 0.52, Math.sin(ca + 0.09) * len * 0.52);
            ctx.lineTo(Math.cos(ca) * len, Math.sin(ca) * len);
            ctx.stroke();
          }
        }

        ctx.restore();
      }

      // Brief specular energy pulse at shatter/reassembly
      if (flashAlpha > 0.01) {
        const flashGrad = ctx.createRadialGradient(ox, oy + glideY, 4, ox, oy + glideY, scale * 2.1);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`);
        flashGrad.addColorStop(0.35, `rgba(125, 211, 252, ${(flashAlpha * 0.6).toFixed(3)})`);
        flashGrad.addColorStop(1, 'rgba(5, 5, 5, 0)');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, vw, vh);
      }

      // Stage 7: Brand wordmark + exact slogan "BEYOND CODE. BEYOND LIMITS."
      if (textAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = textAlpha * logoAlpha;
        ctx.textAlign = 'center';
        const rise = (1 - textAlpha) * 14;
        const titleY = oy + glideY + scale + (isMobile ? 44 : 56) + rise;

        ctx.fillStyle = '#F1F5F9';
        ctx.font = `600 ${isMobile ? 28 : 42}px "Space Grotesk", system-ui, sans-serif`;
        ctx.fillText('V O I D C O R E', ox, titleY);

        // Minimal crimson precision divider
        const lineW = (isMobile ? 36 : 56) * textAlpha;
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(ox - lineW / 2, titleY + (isMobile ? 12 : 16), lineW, 1.5);

        ctx.fillStyle = '#94A3B8';
        ctx.font = `500 ${isMobile ? 11 : 13}px "JetBrains Mono", monospace`;
        ctx.fillText('BEYOND CODE. BEYOND LIMITS.', ox, titleY + (isMobile ? 34 : 42));
        ctx.restore();
      }

      ctx.restore();

      if (p < 1) {
        rafId = requestAnimationFrame(render);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shortMode]);

  return (
    <div
      data-testid="cinematic-intro"
      data-phase={phaseLabel}
      className="fixed inset-0 z-50 bg-[#050505] flex items-center justify-center"
      role="dialog"
      aria-label="VOIDCORE Introduction Animation"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <button
        type="button"
        onClick={finish}
        className="fixed bottom-6 right-6 md:bottom-8 md:right-8 px-5 py-2.5 text-xs font-mono tracking-[0.12em] uppercase text-[#F1F5F9] bg-[#171D28]/80 border border-white/15 rounded-lg hover:border-[#7DD3FC]/70 hover:bg-[#171D28] transition-all duration-200 cursor-pointer backdrop-blur-xl shadow-2xl"
      >
        Skip Intro
      </button>
    </div>
  );
}
