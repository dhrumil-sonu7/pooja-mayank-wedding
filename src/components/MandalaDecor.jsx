import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import mandalaGoldClean from '../../assets/images/mandala-gold-clean.png';

export function MandalaSvg({ className = '' }) {
  return (
    <svg viewBox="0 0 280 280" fill="none" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="0.95" opacity="0.9">
        <circle cx="140" cy="140" r="132" strokeDasharray="3 4" />
        <circle cx="140" cy="140" r="118" />
        <circle cx="140" cy="140" r="96" strokeDasharray="2 3" />
        <circle cx="140" cy="140" r="72" />
        <circle cx="140" cy="140" r="46" strokeDasharray="4 2" />
        <circle cx="140" cy="140" r="22" />
        {Array.from({ length: 16 }).map((_, idx) => {
          const angle = idx * 22.5;
          return (
            <g key={idx} transform={`rotate(${angle} 140 140)`}>
              <path d="M140 8 C147 26, 147 40, 140 50 C133 40, 133 26, 140 8 Z" />
              <path
                d="M140 50 C150 64, 150 80, 140 94 C130 80, 130 64, 140 50 Z"
                fill="currentColor"
                fillOpacity="0.06"
              />
              <path d="M140 94 C146 104, 146 114, 140 122 C134 114, 134 104, 140 94 Z" opacity="0.75" />
              <circle cx="140" cy="24" r="2.2" fill="currentColor" opacity="0.65" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export function CornerOrnament({ className = '', flipX = false, flipY = false }) {
  const scaleX = flipX ? -1 : 1;
  const scaleY = flipY ? -1 : 1;
  return (
    <svg
      viewBox="0 0 84 84"
      fill="none"
      className={className}
      style={{ transform: `scale(${scaleX}, ${scaleY})` }}
      aria-hidden="true"
    >
      <path d="M4 80 V18 C4 10, 10 4, 18 4 H80" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11 80 V22 C11 16, 16 11, 22 11 H80" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" />
      <path
        d="M18 18 C30 18, 38 26, 38 38 C26 38, 18 30, 18 18 Z"
        fill="currentColor"
        opacity="0.22"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path d="M44 11 C49 16, 55 16, 60 11" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M11 44 C16 49, 16 55, 11 60" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="12" cy="12" r="2.8" fill="currentColor" />
    </svg>
  );
}

export function GoldDivider({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-12 sm:w-24 bg-gradient-to-r from-transparent via-[#C89B3C] to-[#C89B3C]" />
      <svg viewBox="0 0 48 22" className="w-10 h-5 text-[#C89B3C]" fill="currentColor">
        <path d="M24 2 L29 11 L24 20 L19 11 Z" />
        <path d="M12 11 C15 7, 17 7, 19 11 C17 15, 15 15, 12 11 Z" opacity="0.75" />
        <path d="M36 11 C33 7, 31 7, 29 11 C31 15, 33 15, 36 11 Z" opacity="0.75" />
        <circle cx="5" cy="11" r="2" opacity="0.65" />
        <circle cx="43" cy="11" r="2" opacity="0.65" />
      </svg>
      <span className="h-px w-12 sm:w-24 bg-gradient-to-l from-transparent via-[#C89B3C] to-[#C89B3C]" />
    </div>
  );
}

/* Festive Marigold & Jasmine Toran Garland Banner */
export function FloralToran({ className = '' }) {
  const swags = [0, 1, 2, 3, 4, 5];
  return (
    <div className={`pointer-events-none w-full overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1200 72" preserveAspectRatio="none" className="w-full h-11 sm:h-14">
        <defs>
          <radialGradient id="marigoldBall" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFE17D" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#C2410C" />
          </radialGradient>
        </defs>
        {swags.map((i) => {
          const x0 = i * 200;
          const xm = x0 + 100;
          const x1 = x0 + 200;
          return (
            <g key={i}>
              {/* Mango leaf / gold thread arc */}
              <path
                d={`M ${x0} 2 Q ${xm} 48 ${x1} 2`}
                fill="none"
                stroke="#C89B3C"
                strokeWidth="2.2"
              />
              {/* Marigold blooms along swag */}
              <circle cx={x0 + 35} cy={17} r="6.5" fill="url(#marigoldBall)" />
              <circle cx={x0 + 68} cy={27} r="7.5" fill="url(#marigoldBall)" />
              <circle cx={xm} cy={30} r="9" fill="#9A1B32" stroke="#E8C97A" strokeWidth="1.5" />
              <circle cx={x0 + 132} cy={27} r="7.5" fill="url(#marigoldBall)" />
              <circle cx={x0 + 165} cy={17} r="6.5" fill="url(#marigoldBall)" />
              {/* Hanging bell / tassel at peak & trough */}
              <g className="toran-sway">
                <line x1={xm} y1={39} x2={xm} y2={54} stroke="#C89B3C" strokeWidth="1.6" />
                <circle cx={xm} cy={57} r="4.5" fill="url(#marigoldBall)" />
                <circle cx={xm} cy={64} r="2.6" fill="#E8C97A" />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* Scroll-drawn golden vine + sacred lotus diamond divider between chapters */
export function ScrollJourneyConnector({ label = 'Next Celebration' }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 90%', 'center 50%'],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 150, damping: 26 });
  const pathLength = useTransform(smoothProgress, [0, 1], [0, 1]);
  const scale = useTransform(smoothProgress, [0, 0.5, 1], [0.76, 1.06, 1]);
  const opacity = useTransform(smoothProgress, [0, 0.35, 1], [0.25, 0.9, 1]);

  return (
    <div
      ref={ref}
      className="relative mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-6 sm:py-9"
      aria-hidden="true"
    >
      <div className="flex w-full items-center gap-4">
        <svg viewBox="0 0 220 12" className="h-3 flex-1 overflow-visible" fill="none">
          <motion.path
            d="M0 6 H220"
            stroke="#C89B3C"
            strokeOpacity={0.5}
            strokeWidth={1}
            style={{ pathLength }}
          />
          <motion.path
            d="M170 6 L208 6"
            stroke="#7A162A"
            strokeWidth={1.6}
            style={{ pathLength, opacity }}
          />
        </svg>

        <motion.svg
          viewBox="0 0 48 48"
          className="h-10 w-10 shrink-0"
          fill="none"
          style={{ scale, opacity }}
        >
          <motion.path
            d="M24 3 L31 17 L45 24 L31 31 L24 45 L17 31 L3 24 L17 17 Z"
            stroke="#C89B3C"
            strokeWidth={1.25}
            style={{ pathLength }}
          />
          <motion.circle
            cx="24"
            cy="24"
            r="6.5"
            stroke="#7A162A"
            strokeWidth={1}
            strokeOpacity={0.8}
            style={{ pathLength }}
          />
          <circle cx="24" cy="24" r="2.4" fill="#C89B3C" />
        </motion.svg>

        <svg viewBox="0 0 220 12" className="h-3 flex-1 overflow-visible" fill="none">
          <motion.path
            d="M220 6 H0"
            stroke="#C89B3C"
            strokeOpacity={0.5}
            strokeWidth={1}
            style={{ pathLength }}
          />
          <motion.path
            d="M50 6 L12 6"
            stroke="#7A162A"
            strokeWidth={1.6}
            style={{ pathLength, opacity }}
          />
        </svg>
      </div>

      {label && (
        <motion.div
          style={{ scale, opacity }}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#C89B3C]/65 bg-[#FFFDF8] px-3.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A162A] shadow-sm"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#C89B3C]" />
          <span>{label}</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[#C89B3C]" />
        </motion.div>
      )}
    </div>
  );
}

const SPARKLES = [
  { left: '9%', top: '18%', dur: '4.2s', delay: '0.2s', size: 7 },
  { left: '88%', top: '22%', dur: '5.1s', delay: '1.1s', size: 8 },
  { left: '16%', top: '48%', dur: '4.8s', delay: '2.0s', size: 6 },
  { left: '83%', top: '54%', dur: '3.9s', delay: '0.7s', size: 7 },
  { left: '11%', top: '78%', dur: '5.3s', delay: '1.6s', size: 8 },
  { left: '91%', top: '82%', dur: '4.5s', delay: '2.5s', size: 6 },
];

/* Multi-layered Scroll-Driven Circular Mandala & Parallax Palace Atmosphere */
export function RoyalAtmosphere() {
  const [visible, setVisible] = useState(false);

  // Keep the 5 spinning mandalas & sparkles paused while the opaque SacredJourney3D covers 100% of the screen
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const heroEl = document.getElementById('hero');
      if (!heroEl) {
        setVisible(true);
        return;
      }
      const next = heroEl.getBoundingClientRect().top <= (window.innerHeight || 800) * 1.15;
      setVisible((prev) => (prev === next ? prev : next));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 75, damping: 20, restDelta: 0.001 });

  // Scroll-driven full circular rotations & orbital circular paths (cos/sin phase-shifted keyframes)
  const mandalaSpinCW = useTransform(smoothScroll, [0, 1], [0, 360]);
  const mandalaSpinCCW = useTransform(smoothScroll, [0, 1], [0, -360]);
  const mandalaSpinCenter = useTransform(smoothScroll, [0, 1], [0, 540]);

  const orbitX1 = useTransform(smoothScroll, [0, 0.25, 0.5, 0.75, 1], [0, 56, 0, -56, 0]);
  const orbitY1 = useTransform(smoothScroll, [0, 0.25, 0.5, 0.75, 1], [-48, 0, 48, 0, -48]);

  const orbitX2 = useTransform(smoothScroll, [0, 0.25, 0.5, 0.75, 1], [0, -64, 0, 64, 0]);
  const orbitY2 = useTransform(smoothScroll, [0, 0.25, 0.5, 0.75, 1], [52, 0, -52, 0, 52]);

  const orbitX3 = useTransform(smoothScroll, [0, 0.25, 0.5, 0.75, 1], [-40, 0, 40, 0, -40]);
  const orbitY3 = useTransform(smoothScroll, [0, 0.25, 0.5, 0.75, 1], [0, -44, 0, 44, 0]);

  const centerScale = useTransform(smoothScroll, [0, 0.35, 0.7, 1], [0.9, 1.08, 0.95, 1.1]);

  return (
    <div
      data-paused={visible ? 'false' : 'true'}
      className="royal-atmosphere pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        contain: 'strict',
        visibility: visible ? 'visible' : 'hidden',
      }}
      aria-hidden="true"
    >
      {/* Warm Royal Ambient Radial Glows (pre-feathered gradients, zero GPU blur rasterization!) */}
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(122,22,42,0.16)_0%,rgba(122,22,42,0.06)_45%,transparent_72%)]"
      />
      <div
        className="absolute top-[42%] -left-32 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle_at_center,rgba(232,175,65,0.24)_0%,rgba(232,175,65,0.09)_44%,transparent_72%)]"
      />
      <div
        className="absolute top-[66%] -right-32 w-[560px] h-[560px] rounded-full bg-[radial-gradient(circle_at_center,rgba(154,27,50,0.15)_0%,rgba(154,27,50,0.05)_44%,transparent_72%)]"
      />

      {/* 1. Top-Left Orbital Gold Paisley Mandala */}
      <motion.div
        style={{ x: orbitX1, y: orbitY1, rotate: mandalaSpinCW, willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute -left-28 sm:-left-36 top-[4%] w-[300px] h-[300px] sm:w-[540px] sm:h-[540px] opacity-32 select-none"
      >
        <img
          src={mandalaGoldClean}
          alt=""
          decoding="async"
          className="w-full h-full object-contain"
          style={{ animation: 'spin-slow 55s linear infinite', willChange: 'transform' }}
        />
      </motion.div>

      {/* 2. Upper-Right Orbital Gold Paisley Mandala */}
      <motion.div
        style={{ x: orbitX2, y: orbitY2, rotate: mandalaSpinCCW, willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute -right-28 sm:-right-36 top-[26%] w-[320px] h-[320px] sm:w-[560px] sm:h-[560px] opacity-30 select-none"
      >
        <img
          src={mandalaGoldClean}
          alt=""
          decoding="async"
          className="w-full h-full object-contain"
          style={{ animation: 'spin-slow 65s linear reverse infinite', willChange: 'transform' }}
        />
      </motion.div>

      {/* 3. Center Royal Mandala Halo */}
      <motion.div
        style={{ rotate: mandalaSpinCenter, scale: centerScale, willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[420px] h-[420px] sm:w-[700px] sm:h-[700px] opacity-22 select-none"
      >
        <img
          src={mandalaGoldClean}
          alt=""
          decoding="async"
          className="w-full h-full object-contain"
          style={{ animation: 'spin-slow 80s linear infinite', willChange: 'transform' }}
        />
      </motion.div>

      {/* 4. Mid-Lower-Left Orbital Mandala */}
      <motion.div
        style={{ x: orbitX3, y: orbitY3, rotate: mandalaSpinCW, willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute -left-24 sm:-left-32 top-[58%] w-[280px] h-[280px] sm:w-[480px] sm:h-[480px] opacity-28 select-none"
      >
        <img
          src={mandalaGoldClean}
          alt=""
          decoding="async"
          className="w-full h-full object-contain"
          style={{ animation: 'spin-slow 50s linear infinite', willChange: 'transform' }}
        />
      </motion.div>

      {/* 5. Lower-Right Orbital Mandala */}
      <motion.div
        style={{ x: orbitX1, y: orbitY2, rotate: mandalaSpinCCW, willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute -right-24 sm:-right-32 bottom-[4%] w-[300px] h-[300px] sm:w-[500px] sm:h-[500px] opacity-30 select-none"
      >
        <img
          src={mandalaGoldClean}
          alt=""
          decoding="async"
          className="w-full h-full object-contain"
          style={{ animation: 'spin-slow 60s linear reverse infinite', willChange: 'transform' }}
        />
      </motion.div>

      {/* Subtle Ornate Gold Side Framing Lines on Desktop */}
      <div className="hidden xl:block absolute inset-y-0 left-6 w-px bg-gradient-to-b from-transparent via-[#C89B3C]/40 to-transparent" />
      <div className="hidden xl:block absolute inset-y-0 right-6 w-px bg-gradient-to-b from-transparent via-[#C89B3C]/40 to-transparent" />

      {/* Twinkling Gold Dust Motes */}
      {SPARKLES.map((s, idx) => (
        <span
          key={idx}
          className="gold-sparkle absolute block rounded-full bg-[#E8C97A]"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            boxShadow: '0 0 12px 3px rgba(232, 201, 122, 0.7)',
            '--dur': s.dur,
            '--delay': s.delay,
          }}
        />
      ))}
    </div>
  );
}
