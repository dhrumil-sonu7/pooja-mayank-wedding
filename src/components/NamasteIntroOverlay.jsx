import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import brideNamastePng from '../../assets/images/bride_namaste.png';
import groomNamastePng from '../../assets/images/groom_namaste.png';
import { useLanguage } from '../context/LanguageContext';

const NAMASTE_VIDEO_PATH = '/videos/bride-groom-namaste.mp4';

/**
 * Full-screen Bride & Groom Namaste Welcome Cinema.
 * Ported with flowing watercolor silk-ribbon waves, drifting marigold/gold/blush petals,
 * soft horizon silhouettes, and swaying antique-gold chimes — styled in this project's
 * royal ivory parchment, maroon, and antique-gold palette & fonts.
 */
export default function NamasteIntroOverlay({ visible, guest, onComplete }) {
  const { lang, t } = useLanguage();
  const videoElRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const finishedRef = useRef(false);
  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [needsTapPlay, setNeedsTapPlay] = useState(false);
  const [loadError, setLoadError] = useState(false);

  // 60fps flowing silk ribbons & drifting marigold / gold / rose petals
  useEffect(() => {
    if (!visible) return;
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const petalPalette = [
      'rgba(200, 155, 60, 0.42)',  // antique gold
      'rgba(122, 22, 42, 0.24)',   // royal maroon blush
      'rgba(232, 135, 30, 0.34)',  // warm marigold
      'rgba(244, 216, 138, 0.46)', // champagne shimmer
    ];
    let petals = [];
    let ribbonGrads = [];

    const buildRibbonGrads = (w, h) => {
      const g1 = ctx.createLinearGradient(0, h * 0.3, w, h * 0.3);
      g1.addColorStop(0, 'rgba(122, 22, 42, 0)');
      g1.addColorStop(0.5, 'rgba(122, 22, 42, 0.09)');
      g1.addColorStop(1, 'rgba(200, 155, 60, 0)');

      const g2 = ctx.createLinearGradient(0, h * 0.66, w, h * 0.66);
      g2.addColorStop(0, 'rgba(200, 155, 60, 0)');
      g2.addColorStop(0.5, 'rgba(200, 155, 60, 0.14)');
      g2.addColorStop(1, 'rgba(122, 22, 42, 0)');

      const g3 = ctx.createLinearGradient(0, h * 0.5, w, h * 0.5);
      g3.addColorStop(0, 'rgba(232, 135, 30, 0)');
      g3.addColorStop(0.5, 'rgba(232, 135, 30, 0.1)');
      g3.addColorStop(1, 'rgba(200, 155, 60, 0)');
      ribbonGrads = [g1, g2, g3];
    };

    const init = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      buildRibbonGrads(canvas.width, canvas.height);
      const count = isMobile ? 22 : 38;
      petals = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: 0.2 + Math.random() * 0.45,
        vy: 0.28 + Math.random() * 0.42,
        size: 4 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.028,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
        color: petalPalette[i % petalPalette.length],
      }));
    };
    init();
    window.addEventListener('resize', init, { passive: true });
    window.addEventListener('orientationchange', init, { passive: true });

    const drawSilkRibbon = (t, yRatio, amp, freq, thickness, grad, speed, edgeColor) => {
      const w = canvas.width;
      const h = canvas.height;
      const steps = isMobile ? 22 : 36;

      ctx.save();
      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const y =
          h * yRatio +
          Math.sin(u * Math.PI * freq + t * speed) * amp +
          Math.cos(u * Math.PI * (freq * 0.55) - t * speed * 0.65) * (amp * 0.4) -
          thickness * (0.3 + 0.7 * Math.sin(u * Math.PI));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const x = u * w;
        const y =
          h * yRatio +
          Math.sin(u * Math.PI * freq + t * speed + 0.45) * amp * 1.05 +
          Math.cos(u * Math.PI * (freq * 0.55) - t * speed * 0.62) * (amp * 0.35) +
          thickness * (0.3 + 0.7 * Math.sin(u * Math.PI));
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const y =
          h * yRatio +
          Math.sin(u * Math.PI * freq + t * speed) * amp +
          Math.cos(u * Math.PI * (freq * 0.55) - t * speed * 0.65) * (amp * 0.4) -
          thickness * (0.3 + 0.7 * Math.sin(u * Math.PI));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    let raf = 0;
    let time = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      time += 0.012;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (ribbonGrads.length === 3) {
        drawSilkRibbon(
          time,
          0.3,
          canvas.height * 0.055,
          1.9,
          isMobile ? 28 : 46,
          ribbonGrads[0],
          0.85,
          'rgba(122, 22, 42, 0.16)',
        );
        drawSilkRibbon(
          time + 2.2,
          0.66,
          canvas.height * 0.05,
          1.6,
          isMobile ? 26 : 44,
          ribbonGrads[1],
          -0.72,
          'rgba(200, 155, 60, 0.28)',
        );
        drawSilkRibbon(
          time + 4.4,
          0.5,
          canvas.height * 0.04,
          2.3,
          isMobile ? 16 : 26,
          ribbonGrads[2],
          1.0,
          'rgba(158, 115, 34, 0.2)',
        );
      }

      for (const p of petals) {
        p.phase += 0.024;
        p.x += p.vx + Math.sin(p.phase) * 0.4;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > canvas.height + 24) {
          p.y = -18;
          p.x = Math.random() * canvas.width;
        }
        if (p.x > canvas.width + 24) p.x = -18;

        const c = Math.cos(p.rot);
        const sn = Math.sin(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.setTransform(c, sn, -sn, c, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.72, -p.size * 0.35, p.size * 0.6, p.size * 0.7, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.6, p.size * 0.7, -p.size * 0.72, -p.size * 0.35, 0, -p.size);
        ctx.fill();
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', init);
      window.removeEventListener('orientationchange', init);
    };
  }, [visible]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  }, [onComplete]);

  const tryPlay = useCallback((el) => {
    if (!el) return;
    el.muted = true;
    el.playsInline = true;
    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => setNeedsTapPlay(false)).catch(() => setNeedsTapPlay(true));
    }
  }, []);

  const setVideoRef = useCallback(
    (node) => {
      videoElRef.current = node;
      if (node) {
        node.setAttribute('webkit-playsinline', 'true');
        node.setAttribute('x-webkit-airplay', 'deny');
        if (visible) tryPlay(node);
      }
    },
    [visible, tryPlay],
  );

  useEffect(() => {
    if (!visible) {
      const v = videoElRef.current;
      if (v) {
        try {
          v.pause();
          v.removeAttribute('src');
          v.load();
        } catch {
          // ignore
        }
      }
      finishedRef.current = false;
      setProgress(0);
      setIsReady(false);
      setNeedsTapPlay(false);
      setLoadError(false);
    }
  }, [visible]);

  const guestGreeting = guest ? t.welcome.greetingFor(guest) : t.hero.warmestWelcomeGeneral;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Bride and Groom Namaste Welcome"
          initial={{ opacity: 1, scale: 1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{
            opacity: 0,
            scale: 1.1,
            filter: 'blur(12px)',
            transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_46%,#fffdf8_0%,#faf2e2_58%,#ecd6b1_100%)] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-center text-[#2b1116]"
        >
          {/* 60fps Silk Ribbons & Drifting Botanical Petals */}
          <canvas
            ref={bgCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          />

          {/* Soft Warm-Gold Horizon Ridge Silhouette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[34vh] min-h-[160px] max-h-[300px]"
          >
            <svg
              viewBox="0 0 1440 300"
              preserveAspectRatio="xMidYMax slice"
              className="h-full w-full"
              fill="none"
            >
              <defs>
                <linearGradient id="royalMistFar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c89b3c" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#eedec2" stopOpacity="0.06" />
                </linearGradient>
                <linearGradient id="royalMistNear" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7a162a" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#e6cba0" stopOpacity="0.34" />
                </linearGradient>
                <linearGradient id="royalRidgeGold" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#c89b3c" stopOpacity="0" />
                  <stop offset="50%" stopColor="#c89b3c" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#c89b3c" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 240 L160 175 L340 205 L535 126 L678 68 L720 42 L766 72 L918 148 L1120 118 L1290 182 L1440 158 L1440 300 L0 300 Z"
                fill="url(#royalMistFar)"
              />
              <path
                d="M535 126 L678 68 L720 42 L766 72 L918 148"
                stroke="url(#royalRidgeGold)"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M0 264 L220 204 L430 238 L660 182 L890 226 L1140 192 L1320 232 L1440 212 L1440 300 L0 300 Z"
                fill="url(#royalMistNear)"
              />
            </svg>
          </div>

          {/* Swaying Minimalist Antique-Gold & Maroon Temple Chimes framing top corners */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-[2] flex justify-between px-7 sm:px-14"
          >
            {[
              { len: 'h-16 sm:h-24', delay: 0, rot: [-1.4, 1.4, -1.4] },
              { len: 'h-14 sm:h-20', delay: 0.5, rot: [1.3, -1.3, 1.3] },
            ].map((chime, idx) => (
              <div key={idx} className="flex items-start gap-4 sm:gap-6">
                {[0, 1].map((sub) => (
                  <motion.div
                    key={sub}
                    animate={{ rotate: sub === 0 ? chime.rot : chime.rot.slice().reverse() }}
                    transition={{
                      repeat: Infinity,
                      duration: 6.2 + sub * 1.4,
                      delay: chime.delay + sub * 0.35,
                      ease: 'easeInOut',
                    }}
                    style={{ transformOrigin: 'top center' }}
                    className="flex flex-col items-center"
                  >
                    <div
                      className={`w-px bg-gradient-to-b from-[#9e7322]/75 via-[#7a162a]/40 to-[#c89b3c]/85 ${
                        sub === 0 ? chime.len : 'h-10 sm:h-16'
                      }`}
                    />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#c89b3c] shadow-[0_0_8px_rgba(200,155,60,0.7)]" />
                    <span className="mt-0.5 h-2 w-1.5 rounded-b-full rounded-t-sm bg-gradient-to-b from-[#f4d88a] to-[#7a162a]/85" />
                  </motion.div>
                ))}
              </div>
            ))}
          </div>

          {/* Soft Breathing Champagne-Gold Halo behind the Namaste portrait (pre-feathered, zero blur pass!) */}
          <motion.div
            aria-hidden="true"
            animate={{ scale: [0.95, 1.07, 0.95], opacity: [0.55, 0.85, 0.55] }}
            transition={{ repeat: Infinity, duration: 7.5, ease: 'easeInOut' }}
            style={{ willChange: 'transform, opacity', transform: 'translateZ(0)' }}
            className="pointer-events-none absolute z-[2] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(244,216,138,0.42)_0%,rgba(200,155,60,0.16)_42%,transparent_72%)] sm:h-[600px] sm:w-[600px]"
          />

          <div className="pointer-events-none fixed inset-3 z-[3] rounded-[26px] border border-[#7a162a]/22 sm:inset-5" />
          <div className="pointer-events-none fixed inset-[18px] z-[3] rounded-[20px] border border-[#c89b3c]/48 sm:inset-[28px]" />

          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-sanskrit relative z-10 text-xs tracking-[0.26em] text-[#7a162a] sm:text-sm"
          >
            {t.gate.mantra}
          </motion.p>

          {/* Centered Circular Namaste Video Portrait — mobile-first viewport-fitted */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 my-3.5 sm:my-4 w-[min(86vw,48svh,400px)] sm:w-[min(78vw,52svh,460px)] [@media(max-height:540px)]:my-2 [@media(max-height:540px)]:w-[min(42vw,46svh)]"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-full border-2 border-[#c89b3c]/65 bg-white shadow-[0_28px_84px_rgba(58,8,18,0.2)]">
              <video
                ref={setVideoRef}
                src={NAMASTE_VIDEO_PATH}
                autoPlay
                muted
                playsInline
                preload="auto"
                onCanPlay={() => setIsReady(true)}
                onLoadedData={(e) => {
                  setIsReady(true);
                  tryPlay(e.currentTarget);
                }}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (v.duration > 0) setProgress((v.currentTime / v.duration) * 100);
                }}
                onEnded={finish}
                onError={() => setLoadError(true)}
                className="h-full w-full object-contain mix-blend-multiply"
              />

              {/* Subtle loading state while video buffers */}
              {!isReady && !loadError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#fffdf8]/90">
                  <span className="h-9 w-9 animate-spin rounded-full border-2 border-[#c89b3c]/30 border-t-[#7a162a]" />
                  <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7a162a]">
                    Preparing Welcome…
                  </p>
                </div>
              )}

              {/* Explicit Tap-to-Play fallback if mobile policy paused autoplay */}
              {needsTapPlay && !loadError && (
                <button
                  type="button"
                  onClick={() => tryPlay(videoElRef.current)}
                  className="cursor-pointer absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#fffdf8]/80 backdrop-blur-sm"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#5c1020] to-[#7a162a] text-[#f4d88a] shadow-xl border border-[#c89b3c]">
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4a0d18]">
                    Tap to Play Namaste
                  </span>
                </button>
              )}

              {/* Static portrait fallback if video fails */}
              {loadError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#fffdf8] px-4 pt-4 text-center">
                  <div className="flex h-3/5 items-end justify-center gap-2">
                    <img
                      src={brideNamastePng}
                      alt="Bride Pooja welcoming with Namaste"
                      className="h-full w-auto object-contain"
                    />
                    <img
                      src={groomNamastePng}
                      alt="Groom Mayank welcoming with Namaste"
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLoadError(false);
                      videoElRef.current?.load();
                    }}
                    className="cursor-pointer mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#c89b3c]/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a162a]"
                  >
                    <RotateCcw className="h-3 w-3" /> Retry
                  </button>
                </div>
              )}
            </div>

            {/* Smooth circular progress ring in royal maroon & gold */}
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              className="pointer-events-none absolute -inset-2.5 h-[calc(100%+20px)] w-[calc(100%+20px)] -rotate-90"
            >
              <circle cx="50" cy="50" r="48.5" fill="none" stroke="rgba(200,155,60,0.28)" strokeWidth="0.65" />
              <circle
                cx="50"
                cy="50"
                r="48.5"
                fill="none"
                stroke="#7a162a"
                strokeWidth="1"
                strokeLinecap="round"
                strokeDasharray="304.7"
                strokeDashoffset={304.7 - (304.7 * progress) / 100}
                style={{ transition: 'stroke-dashoffset 0.12s linear' }}
              />
            </svg>
          </motion.div>

          {/* Personalized Greeting */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18 }}
            className="relative z-10 max-w-xl"
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#9e7322]">
              {t.welcome.badge}
            </p>
            <h2
              className={`mt-1.5 font-display tracking-[0.05em] text-[#4a0d18] leading-snug ${
                lang === 'en' ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-3xl font-semibold'
              }`}
            >
              {guestGreeting}
            </h2>
            <p className="font-serif-royal mt-1 text-base sm:text-lg italic text-[#694348]">
              {t.welcome.subtitlePrefix}{' '}
              <span className="font-semibold not-italic text-[#5c1020]">{t.welcome.coupleShort}</span>
            </p>
          </motion.div>

          {/* Enter Button */}
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
            onClick={finish}
            className="cursor-pointer relative z-10 mt-4 sm:mt-5 inline-flex items-center gap-2 rounded-full border border-[#e8c97a]/75 bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] px-7 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#faf2e2] shadow-[0_10px_28px_rgba(92,16,32,0.3)] transition hover:scale-105 hover:brightness-110 [@media(max-height:540px)]:mt-2.5"
          >
            <span>{t.welcome.enterBtn}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#f4d88a]" />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
