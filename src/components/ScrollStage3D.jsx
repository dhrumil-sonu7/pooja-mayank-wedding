import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';

/**
 * Full-3D scroll-scrubbed stage combining rotateX, alternating rotateY,
 * subtle Z-scale fly-in, vertical drift, and opacity choreography.
 * Runs 100% on GPU compositor transforms — zero React re-renders per scroll frame.
 */
export default function ScrollStage3D({
  children,
  className = '',
  depth = 'dramatic',
  swing = 'center',
  offset = ['start end', 'end start'],
  disabled = false,
  id,
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset,
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    restDelta: 0.001,
    restSpeed: 0.01,
  });

  const rotXStart = depth === 'dramatic' ? 14 : 6;
  const rotXEnd = depth === 'dramatic' ? -9 : -4;
  const rotYStart = swing === 'left' ? -10 : swing === 'right' ? 10 : 0;
  const rotYEnd = swing === 'left' ? 5 : swing === 'right' ? -5 : 0;
  const xStart = swing === 'left' ? -34 : swing === 'right' ? 34 : 0;
  const yStart = depth === 'dramatic' ? 88 : 42;
  const yEnd = depth === 'dramatic' ? -48 : -22;
  const scaleStart = depth === 'dramatic' ? 0.86 : 0.93;
  const scaleEnd = depth === 'dramatic' ? 0.93 : 0.97;

  const rotateX = useTransform(smooth, [0, 0.36, 0.66, 1], [rotXStart, 0, 0, rotXEnd]);
  const rotateY = useTransform(smooth, [0, 0.36, 0.66, 1], [rotYStart, 0, 0, rotYEnd]);
  const x = useTransform(smooth, [0, 0.36, 1], [xStart, 0, 0]);
  const scale = useTransform(smooth, [0, 0.34, 0.68, 1], [scaleStart, 1, 1, scaleEnd]);
  const y = useTransform(smooth, [0, 0.36, 0.68, 1], [yStart, 0, 0, yEnd]);
  const opacity = useTransform(smooth, [0, 0.18, 0.85, 1], [0.2, 1, 1, 0.35]);

  return (
    <div id={id} ref={ref} className={`[perspective:1500px] ${className}`}>
      <motion.div
        style={
          disabled
            ? undefined
            : {
                rotateX,
                rotateY,
                x,
                scale,
                y,
                opacity,
                transformOrigin: '50% 48%',
                transformStyle: 'preserve-3d',
                WebkitTransformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                willChange: 'transform, opacity',
              }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}
