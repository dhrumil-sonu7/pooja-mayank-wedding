import React, { useEffect, useRef } from 'react';

// Shared single IntersectionObserver pauses off-screen glow-ring & sheen compositor layers
let sharedObserver = null;
function getGlowObserver() {
  if (typeof IntersectionObserver === 'undefined') return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.dataset.offscreen = entry.isIntersecting ? 'false' : 'true';
        }
      },
      { rootMargin: '180px 0px 180px 0px', threshold: 0.01 },
    );
  }
  return sharedObserver;
}

/**
 * 3D magnetic tilt + multi-layer bespoke glowing card.
 * Optimizations (zero visual loss):
 * - Caches bounding rect on enter/touchstart (zero forced layout thrashing on move)
 * - Coalesces pointer/touch tilt updates into a single rAF per frame
 * - Pauses off-screen ring & sheen animations via a shared IntersectionObserver
 */
export default function GlowCard({
  children,
  className = '',
  glowColor = 'rgba(200, 155, 60, 0.72)',
  glowSecondary = 'rgba(122, 22, 42, 0.34)',
  borderTint = 'rgba(244, 216, 138, 0.34)',
  ambientGlow,
  tiltStrength = 5,
  style,
  id,
  contentClassName = 'relative z-10 h-full w-full',
  sheen = false,
}) {
  const cardRef = useRef(null);
  const rectRef = useRef(null);
  const rafRef = useRef(0);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const touchOriginRef = useRef(null);
  const touchGlowTimerRef = useRef(null);

  useEffect(() => {
    const el = cardRef.current;
    const obs = getGlowObserver();
    if (!el || !obs) return undefined;
    obs.observe(el);
    return () => {
      obs.unobserve(el);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (touchGlowTimerRef.current) clearTimeout(touchGlowTimerRef.current);
    };
  }, []);

  const flushTilt = () => {
    rafRef.current = 0;
    const el = cardRef.current;
    if (!el) return;
    const rect = rectRef.current || el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = lastPosRef.current.x - rect.left;
    const y = lastPosRef.current.y - rect.top;
    const px = Math.min(1, Math.max(0, x / rect.width));
    const py = Math.min(1, Math.max(0, y / rect.height));

    const rotY = (px - 0.5) * tiltStrength * 2;
    const rotX = (0.5 - py) * tiltStrength * 2;

    el.style.setProperty('--mx', `${x.toFixed(1)}px`);
    el.style.setProperty('--my', `${y.toFixed(1)}px`);
    if (tiltStrength > 0) {
      el.style.transform = `perspective(1150px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(8px)`;
    }
  };

  const scheduleTilt = (clientX, clientY) => {
    lastPosRef.current = { x: clientX, y: clientY };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(flushTilt);
    }
  };

  const clearTouchGlow = () => {
    touchOriginRef.current = null;
    if (touchGlowTimerRef.current) {
      clearTimeout(touchGlowTimerRef.current);
      touchGlowTimerRef.current = null;
    }
    if (cardRef.current) {
      delete cardRef.current.dataset.touching;
    }
  };

  const resetTilt = () => {
    rectRef.current = null;
    clearTouchGlow();
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (!cardRef.current) return;
    if (tiltStrength > 0) {
      cardRef.current.style.transform =
        'perspective(1150px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
  };

  const handlePointerEnter = (e) => {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    rectRef.current = cardRef.current.getBoundingClientRect();
  };

  const handlePointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    if (!rectRef.current && cardRef.current) {
      rectRef.current = cardRef.current.getBoundingClientRect();
    }
    scheduleTilt(e.clientX, e.clientY);
  };

  // On touch devices, skip 3D tilt entirely so vertical scrolling never fights
  // GPU transforms or clips nested cards; only illuminate spotlight on intentional hold.
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1 || !cardRef.current) return;
    const touch = e.touches[0];
    const el = cardRef.current;
    const rect = el.getBoundingClientRect();
    touchOriginRef.current = { x: touch.clientX, y: touch.clientY };
    if (touchGlowTimerRef.current) clearTimeout(touchGlowTimerRef.current);
    touchGlowTimerRef.current = setTimeout(() => {
      if (!touchOriginRef.current || !cardRef.current) return;
      el.style.setProperty('--mx', `${(touch.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--my', `${(touch.clientY - rect.top).toFixed(1)}px`);
      el.dataset.touching = 'true';
    }, 110);
  };

  const handleTouchMove = (e) => {
    const origin = touchOriginRef.current;
    const touch = e.touches[0];
    if (!origin || !touch) return;
    if (Math.hypot(touch.clientX - origin.x, touch.clientY - origin.y) > 8) {
      clearTouchGlow();
    }
  };

  return (
    <div
      id={id}
      ref={cardRef}
      data-offscreen="true"
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={clearTouchGlow}
      onTouchCancel={clearTouchGlow}
      style={{
        '--card-glow': glowColor,
        '--card-glow-2': glowSecondary,
        '--card-border': borderTint,
        '--card-ambient': ambientGlow || glowSecondary,
        ...(tiltStrength > 0
          ? { transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)' }
          : null),
        ...style,
      }}
      className={`glow-card ${className}`}
    >
      {/* Pure GPU-rotated conic halo ring tailored to card's theme */}
      <span aria-hidden="true" className="glow-card-ring" />
      {sheen && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4] overflow-hidden rounded-[inherit]"
          style={{ contain: 'strict', transform: 'translateZ(0)' }}
        >
          <span className="royal-sheen absolute inset-y-0 left-0 w-1/3 bg-[linear-gradient(90deg,transparent,rgba(255,244,207,0.22),transparent)]" />
        </span>
      )}
      <div className={contentClassName}>{children}</div>
    </div>
  );
}
