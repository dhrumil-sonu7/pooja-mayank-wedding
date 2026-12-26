import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

/**
 * Full-3D scroll-scrubbed stage combining rotateX, alternating rotateY,
 * subtle Z-scale fly-in, vertical drift, and opacity choreography.
 * Runs 100% on GPU compositor transforms — promotes GPU backing layers ONLY
 * while near the viewport to keep iOS/Android VRAM well below crash thresholds.
 */
export default function ScrollStage3D({
  children,
  className = '',
  depth = 'dramatic',
  swing = 'center',
  offset = ['start end', 'end start'],
  disabled = false,
  disableTilt = false,
  id,
}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: '140px 0px 140px 0px', threshold: 0.01 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset,
  });

  const rotXStart = depth === 'dramatic' ? (isDesktop ? 14 : 6) : isDesktop ? 6 : 3;
  const rotXEnd = depth === 'dramatic' ? (isDesktop ? -9 : -4) : isDesktop ? -4 : -2;
  const rotYStart = !isDesktop ? 0 : swing === 'left' ? -10 : swing === 'right' ? 10 : 0;
  const rotYEnd = !isDesktop ? 0 : swing === 'left' ? 5 : swing === 'right' ? -5 : 0;
  const xStart = !isDesktop ? 0 : swing === 'left' ? -34 : swing === 'right' ? 34 : 0;
  const yStart = depth === 'dramatic' ? (isDesktop ? 88 : 56) : isDesktop ? 42 : 28;
  const yEnd = depth === 'dramatic' ? (isDesktop ? -48 : -32) : isDesktop ? -22 : -14;
  const scaleStart = depth === 'dramatic' ? 0.86 : 0.93;
  const scaleEnd = depth === 'dramatic' ? 0.93 : 0.97;

  // Bind directly to scrollYProgress (Lenis smooths wheel; touch uses native 120Hz inertia)
  const rotateX = useTransform(scrollYProgress, [0, 0.36, 0.66, 1], [rotXStart, 0, 0, rotXEnd]);
  const rotateY = useTransform(scrollYProgress, [0, 0.36, 0.66, 1], [rotYStart, 0, 0, rotYEnd]);
  const x = useTransform(scrollYProgress, [0, 0.36, 1], [xStart, 0, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.34, 0.68, 1], [scaleStart, 1, 1, scaleEnd]);
  const y = useTransform(scrollYProgress, [0, 0.36, 0.68, 1], [yStart, 0, 0, yEnd]);
  const opacity = useTransform(scrollYProgress, [0, 0.18, 0.85, 1], [0.2, 1, 1, 0.35]);

  return (
    <div id={id} ref={ref} className={`${disableTilt ? '' : '[perspective:1500px]'} ${className}`}>
      <motion.div
        style={
          disabled
            ? undefined
            : disableTilt
              ? {
                  scale,
                  y,
                  opacity,
                  transformOrigin: '50% 50%',
                  willChange: inView ? 'transform, opacity' : 'auto',
                }
              : {
                  rotateX,
                  ...(isDesktop ? { rotateY, x } : null),
                  scale,
                  y,
                  opacity,
                  transformOrigin: '50% 48%',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  willChange: inView ? 'transform, opacity' : 'auto',
                }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}
