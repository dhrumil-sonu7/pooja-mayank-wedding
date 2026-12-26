import React, { useEffect, useRef } from 'react';
import { subscribeItineraryZone } from '../utils/itineraryZone';

const KINDS = [
  'marigold',
  'maroon-heart',
  'marigold',
  'golden-petal',
  'golden-heart',
  'marigold',
  'maroon-heart',
  'golden-petal',
  'marigold',
  'maroon-heart',
];

const PETAL_PATH =
  'M16 2 C24 6, 30 14, 27 24 C24 31, 19 34, 16 34 C13 34, 8 31, 5 24 C2 14, 8 6, 16 2 Z';
const GOLDEN_PETAL_PATH =
  'M16 2 C23 7, 29 16, 25 26 C22 32, 18 34, 16 34 C14 34, 10 32, 7 26 C3 16, 9 7, 16 2 Z';
const HEART_PATH =
  'M16 28 C16 28, 4 20.4, 4 11.6 C4 7.4, 7.3 4.2, 11.2 4.2 C13.5 4.2, 15.2 5.4, 16 7 C16.8 5.4, 18.5 4.2, 20.8 4.2 C24.7 4.2, 28 7.4, 28 11.6 C28 20.4, 16 28, 16 28 Z';

function buildSprite(kind) {
  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.save();
  if (kind === 'marigold' || kind === 'golden-petal') {
    const scale = size / 36;
    ctx.scale(scale, scale);
    ctx.translate(2, 1);
    const p = new Path2D(kind === 'marigold' ? PETAL_PATH : GOLDEN_PETAL_PATH);
    if (kind === 'marigold') {
      const g = ctx.createRadialGradient(11, 11, 1, 16, 18, 22);
      g.addColorStop(0, '#FFE57F');
      g.addColorStop(0.55, '#F59E0B');
      g.addColorStop(1, '#C2410C');
      ctx.fillStyle = g;
      ctx.fill(p);
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(16, 6);
      ctx.quadraticCurveTo(17, 15, 16, 31);
      ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(4, 2, 28, 34);
      g.addColorStop(0, '#FFF5C0');
      g.addColorStop(0.48, '#D4A848');
      g.addColorStop(1, '#8C6219');
      ctx.fillStyle = g;
      ctx.fill(p);
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.7)';
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(16, 5);
      ctx.quadraticCurveTo(15, 14, 16, 31);
      ctx.stroke();
    }
  } else {
    const scale = size / 32;
    ctx.scale(scale, scale);
    const p = new Path2D(HEART_PATH);
    const g = ctx.createLinearGradient(4, 4, 28, 28);
    if (kind === 'golden-heart') {
      g.addColorStop(0, '#FFF3B0');
      g.addColorStop(0.45, '#E5B95C');
      g.addColorStop(1, '#9E7322');
      ctx.fillStyle = g;
      ctx.fill(p);
      ctx.strokeStyle = 'rgba(255, 248, 220, 0.65)';
      ctx.lineWidth = 0.9;
      ctx.stroke(p);
    } else {
      g.addColorStop(0, '#9A1B32');
      g.addColorStop(0.55, '#6B1222');
      g.addColorStop(1, '#3B0812');
      ctx.fillStyle = g;
      ctx.fill(p);
      ctx.strokeStyle = 'rgba(232, 201, 122, 0.8)';
      ctx.lineWidth = 1.1;
      ctx.stroke(p);
    }
  }
  ctx.restore();
  return off;
}

/**
 * Single GPU-composited canvas rendering the exact 20 falling marigold petals,
 * golden petals, golden hearts, and maroon hearts — collapses ~40 nested DOM
 * compositor layers into 1 lightweight DPR-capped layer with zero visual loss.
 */
export default function Petals({ active = true, trackItinerary = false }) {
  const canvasRef = useRef(null);
  const inItineraryRef = useRef(false);

  useEffect(() => {
    return subscribeItineraryZone(trackItinerary, (next) => {
      inItineraryRef.current = next;
    });
  }, [trackItinerary]);

  useEffect(() => {
    if (!active) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sprites = {
      marigold: buildSprite('marigold'),
      'golden-petal': buildSprite('golden-petal'),
      'golden-heart': buildSprite('golden-heart'),
      'maroon-heart': buildSprite('maroon-heart'),
    };

    let petalSeq = 0;
    const particles = Array.from({ length: 20 }, (_, i) => {
      const kind = KINDS[i % KINDS.length];
      const isPetal = kind === 'marigold' || kind === 'golden-petal';
      const seq = isPetal ? petalSeq++ : -1;
      const baseOpacity = 0.48 + Math.random() * 0.4;
      return {
        kind,
        isPetal,
        fadeInItinerary: isPetal && seq % 3 !== 0,
        leftFrac: Math.random(),
        size: (14 + Math.random() * 16) * (isPetal ? 1.1 : 0.95),
        dur: 10 + Math.random() * 9,
        progress: Math.random(),
        drift: (Math.random() - 0.5) * 180,
        spinRad: ((160 + Math.random() * 360) * Math.PI) / 180,
        sway: 16 + Math.random() * 26,
        swayPhase: Math.random() * Math.PI * 2,
        baseOpacity,
        opacity: baseOpacity,
      };
    });

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    let raf = 0;
    let lastTs = performance.now();
    let cssW = window.innerWidth;
    let cssH = window.innerHeight;
    const isMobile =
      window.innerWidth < 768 || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    // 30fps at 1x DPR on mobile cuts full-screen z-60 overdraw by ~78% while keeping petals silky
    const minFrameMs = isMobile ? 33 : 0;
    let dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    const syncSize = () => {
      const mobileNow =
        window.innerWidth < 768 || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
      dpr = mobileNow ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    window.addEventListener('resize', syncSize, { passive: true });

    const tick = (now) => {
      raf = 0;
      if (document.hidden) return;
      if (minFrameMs > 0 && now - lastTs < minFrameMs) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.06, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const inItin = inItineraryRef.current;
      const fadeStep = dt / 0.7;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      for (const p of particles) {
        const speedMul = inItin && p.isPetal ? 0.5 : 1;
        p.progress = (p.progress + (dt * speedMul) / p.dur) % 1;
        p.swayPhase += (dt * speedMul * Math.PI * 3) / p.dur;

        const targetAlpha = inItin && p.fadeInItinerary ? 0 : p.baseOpacity;
        if (p.opacity < targetAlpha) {
          p.opacity = Math.min(targetAlpha, p.opacity + fadeStep);
        } else if (p.opacity > targetAlpha) {
          p.opacity = Math.max(targetAlpha, p.opacity - fadeStep);
        }

        if (p.opacity < 0.01) continue;

        const x =
          p.leftFrac * cssW +
          p.drift * p.progress +
          Math.sin(p.swayPhase) * p.sway;
        const y = -40 + p.progress * (cssH * 1.18 + 40);
        const angle = p.spinRad * p.progress + Math.sin(p.swayPhase) * 0.24;
        const half = p.size * 0.5;
        const c = Math.cos(angle) * dpr;
        const s = Math.sin(angle) * dpr;

        ctx.globalAlpha = p.opacity;
        ctx.setTransform(c, s, -s, c, x * dpr, y * dpr);
        ctx.drawImage(sprites[p.kind], -half, -half, p.size, p.size);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else if (!raf) {
        lastTs = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(tick);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncSize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
      aria-hidden="true"
      data-testid="petals-layer"
    />
  );
}
