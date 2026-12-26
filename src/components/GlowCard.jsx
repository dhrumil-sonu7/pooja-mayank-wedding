import React, { useRef } from 'react';

/**
 * 3D magnetic tilt + multi-layer bespoke glowing card.
 * Features:
 * 1. Continuous subtle animated conic halo ring tailored to the card's dual palette
 * 2. Cursor-tracked high-specularity radial light rim
 * 3. Soft ambient outer halo beneath the card
 * 4. Smooth GPU 3D perspective tilt with zero React re-renders per pointer move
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

  const applyTilt = (clientX, clientY) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const px = Math.min(1, Math.max(0, x / rect.width));
    const py = Math.min(1, Math.max(0, y / rect.height));

    const rotY = (px - 0.5) * tiltStrength * 2;
    const rotX = (0.5 - py) * tiltStrength * 2;

    cardRef.current.style.setProperty('--mx', `${x}px`);
    cardRef.current.style.setProperty('--my', `${y}px`);
    if (tiltStrength > 0) {
      cardRef.current.style.transform = `perspective(1150px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(8px)`;
    }
  };

  const resetTilt = () => {
    if (!cardRef.current) return;
    delete cardRef.current.dataset.touching;
    cardRef.current.style.transform =
      'perspective(1150px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
  };

  const handlePointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    applyTilt(e.clientX, e.clientY);
  };

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    if (!touch || !cardRef.current) return;
    cardRef.current.dataset.touching = 'true';
    applyTilt(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    applyTilt(touch.clientX, touch.clientY);
  };

  return (
    <div
      id={id}
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={resetTilt}
      onTouchCancel={resetTilt}
      style={{
        '--card-glow': glowColor,
        '--card-glow-2': glowSecondary,
        '--card-border': borderTint,
        '--card-ambient': ambientGlow || glowSecondary,
        transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
        ...style,
      }}
      className={`glow-card ${className}`}
    >
      {/* Animated subtle conic halo ring tailored to card's theme */}
      <span aria-hidden="true" className="glow-card-ring" />
      {sheen && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4] overflow-hidden rounded-[inherit]"
        >
          <span className="royal-sheen absolute inset-y-0 left-0 w-1/3 bg-[linear-gradient(90deg,transparent,rgba(255,244,207,0.22),transparent)]" />
        </span>
      )}
      <div className={contentClassName}>{children}</div>
    </div>
  );
}
