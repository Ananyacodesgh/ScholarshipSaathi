import { useEffect, useRef, useState } from 'react';

interface CuteCursorAndScrollProps {
  onScrollProgress: (progress: number) => void;
}

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, .match-card, .chip-btn, .marquee-card';

const GLITTER_COLORS = [
  '#FDE047', // sunny gold
  '#FBBF24', // amber glitter
  '#FB923C', // tangerine shimmer
  '#F472B6', // cotton-candy rose
  '#EC4899', // vibrant pink
  '#FED7AA', // warm peach sparkle
  '#FFFFFF', // crisp starlight glint
];

interface GlitterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  age: number;
  life: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: string;
  shape: 'star4' | 'diamond' | 'dot';
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  rotation: number
) {
  const innerR = outerR * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.25);
  ctx.lineTo(r * 0.75, 0);
  ctx.lineTo(0, r * 1.25);
  ctx.lineTo(-r * 0.75, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function CuteCursorAndScroll({ onScrollProgress }: CuteCursorAndScrollProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const mascotRef = useRef<HTMLDivElement>(null);
  const glitterCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isHopping, setIsHopping] = useState(false);

  // Scroll progress bar + hopping graduation cap buddy
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hopTimer = 0;
    let lastProgress = -1;

    const handleScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
      if (mascotRef.current) {
        const travel = Math.max(10, (window.innerWidth - 40) * progress);
        mascotRef.current.style.transform = `translate3d(${travel}px, 0, 0)`;
        if (!reducedMotion && lastProgress >= 0 && Math.abs(progress - lastProgress) > 0.006) {
          setIsHopping(true);
          window.clearTimeout(hopTimer);
          hopTimer = window.setTimeout(() => setIsHopping(false), 280);
        }
      }

      lastProgress = progress;
      onScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.clearTimeout(hopTimer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [onScrollProgress]);

  // Cute glittery fairy-dust cursor trail + click/tap sparkle burst
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = glitterCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const particles: GlitterParticle[] = [];
    const MAX_PARTICLES = 150;

    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let lastTick = performance.now();
    let lastSpawnX = -999;
    let lastSpawnY = -999;

    const resizeCanvas = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const spawnGlitter = (
      x: number,
      y: number,
      opts?: { burst?: boolean; hovering?: boolean }
    ) => {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const burst = Boolean(opts?.burst);
      const hovering = Boolean(opts?.hovering);
      const roll = Math.random();
      const shape: GlitterParticle['shape'] =
        roll < 0.38 ? 'star4' : roll < 0.65 ? 'diamond' : 'dot';

      const angle = burst
        ? Math.random() * Math.PI * 2
        : Math.random() * Math.PI * 2;
      const speed = burst
        ? 45 + Math.random() * 95
        : 8 + Math.random() * (hovering ? 28 : 20);

      const baseSize =
        shape === 'star4'
          ? 4.2 + Math.random() * (burst || hovering ? 4.4 : 3.4)
          : shape === 'diamond'
            ? 2.6 + Math.random() * 2.8
            : 1.5 + Math.random() * 2.1;

      particles.push({
        x: x + (Math.random() - 0.5) * (burst ? 4 : 10),
        y: y + (Math.random() - 0.5) * (burst ? 4 : 10),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + (burst ? -12 : 6),
        size: baseSize,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 4.5,
        age: 0,
        life: burst ? 0.55 + Math.random() * 0.35 : 0.48 + Math.random() * 0.38,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 10 + Math.random() * 12,
        color: GLITTER_COLORS[Math.floor(Math.random() * GLITTER_COLORS.length)],
        shape,
      });
    };

    const startLoop = () => {
      if (rafId) return;
      lastTick = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTick) / 1000));
      lastTick = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }

        const progress = p.age / p.life;
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 42 * dt; // soft fairy-dust float downward
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;

        const fade = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
        const twinkle = 0.58 + 0.42 * Math.sin(p.twinklePhase + p.age * p.twinkleSpeed);
        const alpha = Math.max(0, Math.min(1, fade * twinkle));
        const scale = 0.55 + 0.45 * (1 - progress * 0.45);
        const radius = p.size * scale;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.shape === 'star4' ? 10 : 6;

        if (p.shape === 'star4') {
          drawFourPointStar(ctx, p.x, p.y, radius, p.rotation);
          // Crisp bright center glint
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.8, radius * 0.22), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'diamond') {
          drawDiamond(ctx, p.x, p.y, radius, p.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!finePointer && e.pointerType === 'touch') return;
      const x = e.clientX;
      const y = e.clientY;
      const target = e.target instanceof Element ? e.target : null;
      const hovering = Boolean(target?.closest(INTERACTIVE_SELECTOR));

      if (lastSpawnX < -500) {
        lastSpawnX = x;
        lastSpawnY = y;
      }

      const dx = x - lastSpawnX;
      const dy = y - lastSpawnY;
      const dist = Math.hypot(dx, dy);

      if (dist >= 7) {
        const steps = Math.min(5, Math.max(1, Math.floor(dist / 12)));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const ix = lastSpawnX + dx * t;
          const iy = lastSpawnY + dy * t;
          spawnGlitter(ix, iy, { hovering });
          if (hovering || Math.random() < 0.45) {
            spawnGlitter(ix, iy, { hovering });
          }
        }
        lastSpawnX = x;
        lastSpawnY = y;
        startLoop();
      }
    };

    const handlePointerLeave = () => {
      lastSpawnX = -999;
      lastSpawnY = -999;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const count = finePointer ? 12 : 9;
      for (let i = 0; i < count; i++) {
        spawnGlitter(e.clientX, e.clientY, { burst: true });
      }
      startLoop();

      if (!finePointer) {
        const ripple = document.createElement('span');
        ripple.className = 'tap-ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        document.body.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 480);
      }
    };

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <>
      <div className="scroll-progress-wrap" aria-hidden="true">
        <div ref={barRef} className="scroll-progress-bar" />
      </div>

      <div
        ref={mascotRef}
        className={`scroll-mascot ${isHopping ? 'is-hopping' : ''}`}
        aria-hidden="true"
      >
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
          <defs>
            <linearGradient id="mascotCapGrad" x1="2" y1="6" x2="26" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="55%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <path
            d="M14 5L26 11L14 17L2 11L14 5Z"
            fill="url(#mascotCapGrad)"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M7 13.5V19C9.5 21.8 18.5 21.8 21 19V13.5"
            fill="url(#mascotCapGrad)"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M24 12V19" stroke="#FBBF24" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="24" cy="20" r="1.6" fill="#FBBF24" />
          <circle cx="11.8" cy="17.2" r="1" fill="#FFFFFF" />
          <circle cx="16.2" cy="17.2" r="1" fill="#FFFFFF" />
          <path d="M12.6 19C13.4 19.7 14.6 19.7 15.4 19" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </div>

      <canvas ref={glitterCanvasRef} className="glitter-trail-canvas" aria-hidden="true" />
    </>
  );
}
