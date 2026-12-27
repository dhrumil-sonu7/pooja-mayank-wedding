import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CalendarPlus, RotateCcw, Sparkles } from 'lucide-react';
import { formatInvitedDates, getAllowedDates, getFilteredWeddingDays } from '../data/events';
import { downloadAllEventsIcs } from '../utils/calendar';
import { playRevealSparkle } from '../utils/templeChimes';
import { useLanguage } from '../context/LanguageContext';
import GlowCard from './GlowCard';
import ScrollStage3D from './ScrollStage3D';
import { CornerOrnament, GoldDivider } from './MandalaDecor';

const GRID_W = 64;
const GRID_H = 36;
const GRID_TOTAL = GRID_W * GRID_H;

/**
 * Interactive Royal Scratch-to-Reveal Muhurat Card.
 * Engineered for zero crashes on iOS WebKit (Safari & Chrome) and Android:
 * - Zero getImageData() GPU readbacks: tracks cleared area via a tiny 2.3 KB JS Uint8Array grid
 * - Caps canvas DPR at 1.5x (44% less GPU VRAM on Retina phones)
 * - Uses UNTRANSFORMED layout dimensions (clientWidth/clientHeight) and caches bounding rect during drag
 * - Guards pointer capture calls and skips micro-resize foil wipes during mobile scroll rubber-banding
 */
export default function ScratchCard({ guest }) {
  const { lang } = useLanguage();
  const allowedDates = React.useMemo(() => getAllowedDates(guest), [guest]);
  const visibleDays = React.useMemo(() => getFilteredWeddingDays(guest), [guest]);
  const isSingleDay = allowedDates.length === 1;
  const formattedDates = React.useMemo(
    () => formatInvitedDates(allowedDates, lang),
    [allowedDates, lang],
  );
  const canvasRef = useRef(null);
  const sparkCanvasRef = useRef(null);
  const containerRef = useRef(null);
  const isDrawingRef = useRef(false);
  const dragRectRef = useRef(null);
  const lastPointRef = useRef(null);
  const lastSizeRef = useRef({ w: 0, h: 0 });
  const sparksRef = useRef([]);
  const gridRef = useRef(new Uint8Array(GRID_TOTAL));
  const clearedCountRef = useRef(0);
  const revealedRef = useRef(false);
  const lastPctReportedRef = useRef(0);
  const [revealed, setRevealed] = useState(false);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    revealedRef.current = revealed;
  }, [revealed]);

  const copy =
    lang === 'gu'
      ? {
          eyebrow: '॥ શુભ મુહૂર્ત ॥',
          title: isSingleDay ? 'શુભ તારીખ ઉઘાડો' : 'શુભ તારીખો ઉઘાડો',
          subtitle: 'અમારા શુભ વિવાહનું મુહૂર્ત જોવા સોનેરી સીલ ઘસો,',
          youFallback: 'આપ અને આપનો પરિવાર',
          foilTop: '॥ શુભ વિવાહ ॥',
          foilMain: 'અહીં ઘસીને તારીખ જુઓ',
          foilHint: 'હસ્તમેળાપની શુભ ઘડી ઉઘાડવા આંગળી ફેરવો',
          revealedTag: isSingleDay ? 'શુભ લગ્ન તારીખ' : 'શુભ લગ્ન તારીખો',
          revealedDates: formattedDates,
          hastMelapLabel: 'હસ્તમેળાપ મુહૂર્ત',
          hastMelapDate: 'સોમવાર, ૧૫ ફેબ્રુઆરી ૨૦૨૭ · સાંજે ૬:૩૦',
          hastMelapVenue: 'ભવન્સ પાર્ટી પ્લોટ, વડોદરા',
          blessingQuote: '“અમારા આંગણે આપનું હાસ્ય એ જ સૌથી મોટી ભેટ છે; આપના આશીર્વાદ એ જ સાચો ખજાનો.”',
          quickUnveil: 'એક ટૅપમાં ઉઘાડો',
          unveiledSuffix: '% ઉઘાડ્યું, થોડું વધુ ઘસો',
          saveAllDates: isSingleDay ? 'તારીખ કૅલેન્ડરમાં સાચવો' : 'બધી તારીખો કૅલેન્ડરમાં સાચવો',
          reseal: 'ફરી સીલ કરો',
        }
      : lang === 'hi'
        ? {
            eyebrow: '॥ शुभ मुहूर्त ॥',
            title: isSingleDay ? 'शुभ तिथि जानें' : 'शुभ तिथियाँ जानें',
            subtitle: 'विवाह का पावन मुहूर्त देखने सुनहरी मुहर को खुरचें,',
            youFallback: 'आप एवं आपका परिवार',
            foilTop: '॥ शुभ विवाह ॥',
            foilMain: 'यहाँ खुरचकर तिथि देखें',
            foilHint: 'हस्त मिलाप की शुभ घड़ी देखने उँगली फेरें',
            revealedTag: isSingleDay ? 'शुभ विवाह तिथि' : 'शुभ विवाह तिथियाँ',
            revealedDates: formattedDates,
            hastMelapLabel: 'हस्त मिलाप मुहूर्त',
            hastMelapDate: 'सोमवार, १५ फरवरी २०२७ · सायं ६:३० बजे',
            hastMelapVenue: 'भवन्स पार्टी प्लॉट, वडोदरा',
            blessingQuote: '“हमारे आँगन में आपकी हँसी ही सबसे बड़ा उपहार है; आपका आशीर्वाद ही सच्चा खज़ाना।”',
            quickUnveil: 'एक टैप में देखें',
            unveiledSuffix: '% खुला, थोड़ा और खुरचें',
            saveAllDates: isSingleDay ? 'तिथि कैलेंडर में सहेजें' : 'सभी तिथियाँ कैलेंडर में सहेजें',
            reseal: 'फिर से सील करें',
          }
        : {
            eyebrow: 'Shubh Muhurat',
            title: isSingleDay ? 'Scratch to Reveal the Date' : 'Scratch to Reveal the Dates',
            subtitle: 'Brush away the gold seal to unveil the hour we have waited for,',
            youFallback: 'You & Your Family',
            foilTop: 'SHUBH VIVAH · 2027',
            foilMain: isSingleDay ? 'Scratch to Reveal the Date' : 'Scratch to Reveal the Dates',
            foilHint: 'Slide your finger or cursor across the gold seal',
            revealedTag: isSingleDay ? 'Save the Sacred Date' : 'Save the Sacred Dates',
            revealedDates: formattedDates,
            hastMelapLabel: 'Hast Melap Muhurat',
            hastMelapDate: 'Monday, 15th Feb 2027 · 6:30 PM IST',
            hastMelapVenue: 'Bhavans Party Plot, Vadodara',
            blessingQuote: '“Your laughter around our table is the finest gift; your blessings are the light we carry forward.”',
            quickUnveil: 'Tap to Unveil',
            unveiledSuffix: '% Unveiled, Keep Scratching',
            saveAllDates: isSingleDay ? 'Save Date (.ics)' : 'Save All Dates (.ics)',
            reseal: 'Reseal Card',
          };

  const guestLabel =
    guest && !guest.isGeneral && guest.names ? guest.names : copy.youFallback;

  const resetGrid = useCallback(() => {
    gridRef.current.fill(0);
    clearedCountRef.current = 0;
    lastPctReportedRef.current = 0;
  }, []);

  const paintFoil = useCallback(
    (force = false) => {
      const canvas = canvasRef.current;
      const box = containerRef.current;
      if (!canvas || !box) return;
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (w < 20 || h < 20) return;

      // Avoid wiping in-progress scratches or reallocating bitmaps on tiny mobile scroll shifts
      if (
        !force &&
        lastSizeRef.current.w > 0 &&
        Math.abs(w - lastSizeRef.current.w) < 2 &&
        Math.abs(h - lastSizeRef.current.h) < 2
      ) {
        return;
      }
      lastSizeRef.current = { w, h };

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      // Multi-stop brushed antique gold foil gradient matching this project's palette
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#9e7322');
      grad.addColorStop(0.24, '#f4d88a');
      grad.addColorStop(0.48, '#c89b3c');
      grad.addColorStop(0.72, '#fae5ad');
      grad.addColorStop(1, '#8c6219');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Brushed metallic micro-grain texture
      for (let i = 0; i < 360; i++) {
        const gx = Math.random() * w;
        const gy = Math.random() * h;
        const len = 12 + Math.random() * 44;
        ctx.strokeStyle =
          Math.random() > 0.5 ? 'rgba(255,248,220,0.18)' : 'rgba(74,13,24,0.11)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + len, gy + (Math.random() - 0.5) * 2);
        ctx.stroke();
      }

      // Concentric sacred lotus engraving centered precisely in the frame
      ctx.save();
      ctx.translate(w / 2, h / 2);
      const radiusBase = Math.min(w, h);
      ctx.strokeStyle = 'rgba(74,13,24,0.22)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, radiusBase * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, radiusBase * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -radiusBase * 0.24, 6.5, Math.min(20, radiusBase * 0.07), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Inner foil border aligned concentrically with the rounded frame
      ctx.strokeStyle = 'rgba(74,13,24,0.34)';
      ctx.lineWidth = 1.25;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(14, 14, w - 28, h - 28, 12);
        ctx.stroke();
      } else {
        ctx.strokeRect(14, 14, w - 28, h - 28);
      }

      // Embossed prompt text centered with safe maxWidth
      const maxTextW = Math.max(120, w - 56);
      ctx.fillStyle = '#3d0813';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sansFont =
        lang === 'gu'
          ? '"Noto Sans Gujarati", sans-serif'
          : lang === 'hi'
            ? '"Noto Sans Devanagari", sans-serif'
            : '"DM Sans", sans-serif';
      const serifFont =
        lang === 'gu'
          ? '"Noto Serif Gujarati", Georgia, serif'
          : lang === 'hi'
            ? '"Tiro Devanagari Sanskrit", Georgia, serif'
            : 'italic 600 28px "Cormorant Garamond", Georgia, serif';

      ctx.font = `700 11px ${sansFont}`;
      ctx.fillText(copy.foilTop, w / 2, h / 2 - 28, maxTextW);
      ctx.font = lang === 'en' ? serifFont : `700 23px ${serifFont}`;
      ctx.fillText(copy.foilMain, w / 2, h / 2 + 4, maxTextW);
      ctx.font = `500 11px ${sansFont}`;
      ctx.fillStyle = 'rgba(61,8,19,0.78)';
      ctx.fillText(copy.foilHint, w / 2, h / 2 + 34, maxTextW);

      resetGrid();
    },
    [copy.foilHint, copy.foilMain, copy.foilTop, lang, resetGrid],
  );

  useEffect(() => {
    paintFoil(true);
    let mounted = true;
    if ('fonts' in document) {
      document.fonts.ready.then(() => {
        if (mounted && !revealedRef.current && clearedCountRef.current === 0) {
          paintFoil(true);
        }
      });
    }
    const box = containerRef.current;
    let ro = null;
    if (box && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!revealedRef.current) paintFoil(false);
      });
      ro.observe(box);
    }
    const onResize = () => {
      dragRectRef.current = null;
      if (!revealedRef.current) paintFoil(false);
    };
    let orientTimer = null;
    const onOrientationChange = () => {
      dragRectRef.current = null;
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(() => {
        if (!revealedRef.current) paintFoil(true);
      }, 220);
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange, { passive: true });
    return () => {
      mounted = false;
      ro?.disconnect();
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
    };
  }, [paintFoil, revealed]);

  const startSparkLoopRef = useRef(() => {});

  // Gold dust spark particle animation loop — runs strictly on demand while sparks are alive!
  useEffect(() => {
    const sc = sparkCanvasRef.current;
    const box = containerRef.current;
    if (!sc || !box) return undefined;
    const ctx = sc.getContext('2d');
    if (!ctx) return undefined;
    let raf = 0;

    const tick = () => {
      raf = 0;
      if (sparksRef.current.length === 0) {
        if (sc.width !== 0 || sc.height !== 0) {
          sc.width = 0;
          sc.height = 0;
        }
        return;
      }
      const bw = box.clientWidth;
      const bh = box.clientHeight;
      if (sc.width !== bw || sc.height !== bh) {
        sc.width = bw;
        sc.height = bh;
      }
      ctx.clearRect(0, 0, sc.width, sc.height);
      const alive = [];
      for (const s of sparksRef.current) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.08;
        s.alpha -= 0.025;
        if (s.alpha > 0) {
          ctx.globalAlpha = s.alpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
          alive.push(s);
        }
      }
      ctx.globalAlpha = 1;
      sparksRef.current = alive;
      if (alive.length > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    startSparkLoopRef.current = () => {
      if (!raf && sparksRef.current.length > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    return () => {
      startSparkLoopRef.current = () => {};
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const spawnSparks = (x, y, count = 6) => {
    const colors = ['#fff3c4', '#f4d88a', '#c89b3c', '#ffffff'];
    const room = Math.max(0, 48 - sparksRef.current.length);
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 2.6;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.1,
        size: 1.2 + Math.random() * 2.3,
        alpha: 0.95,
        color: colors[i % colors.length],
      });
    }
    startSparkLoopRef.current();
  };

  // Pure CPU coverage mark — zero getImageData() GPU readbacks, zero WebKit crashes!
  const markGridDisc = (cx, cy, radius, w, h) => {
    const grid = gridRef.current;
    const minCol = Math.max(0, Math.floor(((cx - radius) / w) * GRID_W));
    const maxCol = Math.min(GRID_W - 1, Math.floor(((cx + radius) / w) * GRID_W));
    const minRow = Math.max(0, Math.floor(((cy - radius) / h) * GRID_H));
    const maxRow = Math.min(GRID_H - 1, Math.floor(((cy + radius) / h) * GRID_H));
    const r2 = radius * radius;

    for (let row = minRow; row <= maxRow; row++) {
      const py = ((row + 0.5) / GRID_H) * h;
      const dy = py - cy;
      const rowOffset = row * GRID_W;
      for (let col = minCol; col <= maxCol; col++) {
        const idx = rowOffset + col;
        if (grid[idx]) continue;
        const px = ((col + 0.5) / GRID_W) * w;
        const dx = px - cx;
        if (dx * dx + dy * dy <= r2) {
          grid[idx] = 1;
          clearedCountRef.current += 1;
        }
      }
    }
  };

  const evaluateProgress = () => {
    if (revealedRef.current) return;
    const pct = Math.min(100, Math.round((clearedCountRef.current / GRID_TOTAL) * 100));
    if (pct !== lastPctReportedRef.current) {
      lastPctReportedRef.current = pct;
      setPercent(pct);
    }
    if (pct >= 46) {
      revealedRef.current = true;
      isDrawingRef.current = false;
      dragRectRef.current = null;
      lastPointRef.current = null;
      setRevealed(true);
      setPercent(100);
      playRevealSparkle();
      const box = containerRef.current;
      if (box) {
        spawnSparks(box.clientWidth / 2, box.clientHeight / 2, 36);
      }
    }
  };

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const box = containerRef.current;
    if (!canvas || !box || revealedRef.current) return;
    const rect = dragRectRef.current || box.getBoundingClientRect();
    dragRectRef.current = rect;
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!rect.width || !rect.height || !w || !h) return;

    const x = ((clientX - rect.left) / rect.width) * w;
    const y = ((clientY - rect.top) / rect.height) * h;
    const dpr = canvas.width / w;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 54;

    const prev = lastPointRef.current;
    if (prev) {
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(x, y);
      ctx.stroke();

      // Sample along drag segment so fast swipes mark every covered grid cell accurately
      const dist = Math.hypot(x - prev.x, y - prev.y);
      const steps = Math.max(1, Math.ceil(dist / 18));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        markGridDisc(prev.x + (x - prev.x) * t, prev.y + (y - prev.y) * t, 27, w, h);
      }
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 27, 0, Math.PI * 2);
      ctx.fill();
      markGridDisc(x, y, 27, w, h);
    }
    lastPointRef.current = { x, y };
    spawnSparks(x, y, 4);
    evaluateProgress();
  };

  const endStroke = (target, pointerId) => {
    isDrawingRef.current = false;
    dragRectRef.current = null;
    lastPointRef.current = null;
    if (target && pointerId != null && typeof target.releasePointerCapture === 'function') {
      try {
        target.releasePointerCapture(pointerId);
      } catch {
        // ignore if already released / unmounted
      }
    }
    evaluateProgress();
  };

  const handleReset = () => {
    revealedRef.current = false;
    setRevealed(false);
    setPercent(0);
    lastPointRef.current = null;
    dragRectRef.current = null;
    lastSizeRef.current = { w: 0, h: 0 };
    resetGrid();
    window.requestAnimationFrame(() => paintFoil(true));
  };

  return (
    <section id="muhurat" className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="mb-8 text-center">
        <p className="font-sanskrit text-sm text-[#9e7322]">
          {copy.eyebrow}
        </p>
        <h2
          className={`gold-shimmer-text mt-2 ${
            lang === 'en'
              ? 'font-display text-2xl sm:text-4xl tracking-[0.06em] px-4 py-1'
              : 'font-display text-3xl sm:text-4xl font-semibold'
          }`}
        >
          {copy.title}
        </h2>
        <p className="mx-auto mt-1 max-w-md text-xs sm:text-sm leading-relaxed text-[#694348]">
          {copy.subtitle} <span className="font-semibold text-[#5c1020]">{guestLabel}</span>
        </p>
      </div>

      <ScrollStage3D depth="gentle">
        <GlowCard
          tiltStrength={1.2}
          glowColor="rgba(244, 216, 138, 0.85)"
          glowSecondary="rgba(122, 22, 42, 0.42)"
          borderTint="rgba(200, 155, 60, 0.34)"
          ambientGlow="rgba(200, 155, 60, 0.32)"
          className="mx-auto w-full max-w-[600px] overflow-hidden rounded-[28px] border border-[#c89b3c]/75 bg-gradient-to-br from-[#4a0d18] via-[#5c1020] to-[#32060f] royal-card-shadow"
        >
          <div className="p-2.5">
          <div
            ref={containerRef}
            className="relative w-full select-none overflow-hidden rounded-[20px]"
            style={{
              isolation: 'isolate',
              transform: 'translateZ(0)',
              clipPath: 'inset(0 round 20px)',
              WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            }}
          >
            {/* Revealed Royal Ivory Muhurat Card (in-flow so EN/GU/HI always fits cleanly!) */}
            <div className="relative z-0 flex min-h-[290px] w-full flex-col items-center justify-center bg-[#faf2e2] bg-card-silk px-6 py-8 text-center sm:min-h-[320px] sm:px-8 sm:py-9">
              <div className="pointer-events-none absolute inset-3 rounded-[14px] border border-[#c89b3c]/45" />
              <CornerOrnament className="pointer-events-none absolute top-3.5 left-3.5 w-7 h-7 text-[#c89b3c]" />
              <CornerOrnament className="pointer-events-none absolute top-3.5 right-3.5 w-7 h-7 text-[#c89b3c]" flipX />
              <CornerOrnament className="pointer-events-none absolute bottom-3.5 left-3.5 w-7 h-7 text-[#c89b3c]" flipY />
              <CornerOrnament className="pointer-events-none absolute bottom-3.5 right-3.5 w-7 h-7 text-[#c89b3c]" flipX flipY />

              <p className="relative z-10 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9e7322]">
                {copy.revealedTag}
              </p>
              <h3 className="relative z-10 gold-shimmer-text mt-2 font-display text-2xl sm:text-3xl tracking-wide">
                {copy.revealedDates}
              </h3>

              <GoldDivider className="relative z-10 my-3.5" />

              <div className="relative z-10 mx-auto w-full max-w-[350px] rounded-2xl border border-[#c89b3c]/55 bg-[#fffdf8] px-5 py-4 text-center shadow-xs">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9e7322]">
                  {copy.hastMelapLabel}
                </p>
                <p className="font-serif-royal mt-1 text-lg sm:text-xl font-bold text-[#4a0d18]">
                  {copy.hastMelapDate}
                </p>
                <p className="mt-0.5 text-xs text-[#694348]">{copy.hastMelapVenue}</p>
              </div>

              <p className="relative z-10 font-serif-royal mt-3.5 text-sm sm:text-base italic text-[#5c1020]">
                {copy.blessingQuote}
              </p>
            </div>

            {/* Scratchable Foil Canvas — ALWAYS locked 100% flush to all 4 rounded corners */}
            <AnimatePresence>
              {!revealed && (
                <motion.canvas
                  ref={canvasRef}
                  exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } }}
                  onPointerDown={(e) => {
                    isDrawingRef.current = true;
                    dragRectRef.current = containerRef.current?.getBoundingClientRect() || null;
                    lastPointRef.current = null;
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore unsupported capture
                    }
                    scratchAt(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawingRef.current) return;
                    scratchAt(e.clientX, e.clientY);
                  }}
                  onPointerUp={(e) => endStroke(e.currentTarget, e.pointerId)}
                  onPointerCancel={(e) => endStroke(e.currentTarget, e.pointerId)}
                  style={{ borderRadius: '20px' }}
                  className="absolute inset-0 z-10 block h-full w-full cursor-crosshair rounded-[20px] touch-none"
                />
              )}
            </AnimatePresence>

            {/* Gold Dust Sparkle Overlay */}
            <canvas
              ref={sparkCanvasRef}
              aria-hidden="true"
              style={{ borderRadius: '20px' }}
              className="pointer-events-none absolute inset-0 z-20 block h-full w-full rounded-[20px]"
            />
          </div>
          </div>
        </GlowCard>
      </ScrollStage3D>

      {/* Action Bar below Scratch Card */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!revealed ? (
          <button
            type="button"
            onClick={() => {
              revealedRef.current = true;
              setRevealed(true);
              setPercent(100);
              playRevealSparkle();
              const box = containerRef.current;
              if (box) spawnSparks(box.clientWidth / 2, box.clientHeight / 2, 36);
            }}
            className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#c89b3c]/70 bg-[#fffdf8] px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5c1020] shadow-xs transition hover:bg-[#5c1020] hover:text-[#faf2e2]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#c89b3c]" />
            {percent > 0 ? `${percent}${copy.unveiledSuffix}` : copy.quickUnveil}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => downloadAllEventsIcs(visibleDays)}
              className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#c89b3c] bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#faf2e2] shadow-sm transition hover:brightness-110"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-[#f4d88a]" />
              {copy.saveAllDates}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#c89b3c]/60 bg-[#fffdf8] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020] transition hover:bg-[#faf2e2]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#9e7322]" />
              {copy.reseal}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
