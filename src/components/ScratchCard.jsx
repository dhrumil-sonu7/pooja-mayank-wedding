import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CalendarPlus, RotateCcw, Sparkles } from 'lucide-react';
import { WEDDING_DAYS } from '../data/events';
import { downloadAllEventsIcs } from '../utils/calendar';
import { playRevealSparkle } from '../utils/templeChimes';
import { useLanguage } from '../context/LanguageContext';
import GlowCard from './GlowCard';
import ScrollStage3D from './ScrollStage3D';
import { CornerOrnament, GoldDivider } from './MandalaDecor';

/**
 * Interactive Royal Scratch-to-Reveal Muhurat Card.
 * Includes full alignment fixes:
 * - Uses UNTRANSFORMED layout dimensions (clientWidth/clientHeight), never getBoundingClientRect()
 * - Normalized pointer coordinate mapping remains exact even under ScrollStage3D 3D tilt/scale
 * - ResizeObserver + document.fonts.ready + debounced orientationchange foil repaint
 * - In-flow revealed content prevents clipping across English / Gujarati / Hindi
 * - Foil & spark canvases locked flush to all 4 rounded corners
 */
export default function ScratchCard({ guest }) {
  const { lang } = useLanguage();
  const canvasRef = useRef(null);
  const sparkCanvasRef = useRef(null);
  const containerRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const sparksRef = useRef([]);
  const moveCounterRef = useRef(0);
  const [revealed, setRevealed] = useState(false);
  const [percent, setPercent] = useState(0);

  const copy =
    lang === 'gu'
      ? {
          eyebrow: '॥ શુભ મુહૂર્ત ॥',
          title: 'શુભ તારીખો ઉઘાડો',
          subtitle: 'અમારા શુભ વિવાહનું મુહૂર્ત જોવા માટે સોનેરી આવરણ ઘસો,',
          youFallback: 'આપ અને આપનો પરિવાર',
          foilTop: '॥ શુભ વિવાહ ॥',
          foilMain: 'અહીં ઘસીને તારીખ જુઓ',
          foilHint: 'હસ્તમેળાપ મુહૂર્ત ઉઘાડવા આંગળી ફેરવો',
          revealedTag: 'શુભ લગ્ન તારીખો',
          revealedDates: '૧૩, ૧૪, ૧૫ અને ૧૭ ફેબ્રુઆરી ૨૦૨૭',
          hastMelapLabel: 'હસ્તમેળાપ મુહૂર્ત',
          hastMelapDate: 'સોમવાર, ૧૫ ફેબ્રુઆરી ૨૦૨૭ · સાંજે ૬:૩૦',
          hastMelapVenue: 'ભવન્સ પાર્ટી પ્લોટ, વડોદરા',
          blessingQuote: '“આપના આશીર્વાદ એ જ અમારો સૌથી મોટો ઉપહાર છે.”',
          quickUnveil: 'એક ટૅપમાં ઉઘાડો',
          unveiledSuffix: '% ઉઘાડ્યું — થોડું વધુ ઘસો',
          saveAllDates: 'બધી તારીખો કૅલેન્ડરમાં સાચવો',
          reseal: 'ફરી સીલ કરો',
        }
      : lang === 'hi'
        ? {
            eyebrow: '॥ शुभ मुहूर्त ॥',
            title: 'शुभ तिथियाँ जानें',
            subtitle: 'विवाह मुहूर्त देखने हेतु सुनहरी परत को खुरचें,',
            youFallback: 'आप एवं आपका परिवार',
            foilTop: '॥ शुभ विवाह ॥',
            foilMain: 'यहाँ खुरचकर तिथि देखें',
            foilHint: 'हस्त मिलाप मुहूर्त देखने हेतु उँगली फेरें',
            revealedTag: 'शुभ विवाह तिथियाँ',
            revealedDates: '१३, १४, १५ एवं १७ फरवरी २०२७',
            hastMelapLabel: 'हस्त मिलाप मुहूर्त',
            hastMelapDate: 'सोमवार, १५ फरवरी २०२७ · सायं ६:३० बजे',
            hastMelapVenue: 'भवन्स पार्टी प्लॉट, वडोदरा',
            blessingQuote: '“आपका आशीर्वाद ही हमारा सबसे बड़ा उपहार है।”',
            quickUnveil: 'एक टैप में देखें',
            unveiledSuffix: '% खुला — थोड़ा और खुरचें',
            saveAllDates: 'सभी तिथियाँ कैलेंडर में सहेजें',
            reseal: 'फिर से सील करें',
          }
        : {
            eyebrow: 'Shubh Muhurat',
            title: 'Unveil the Wedding Dates',
            subtitle: 'Scratch the royal gold foil to reveal our auspicious muhurat,',
            youFallback: 'You & Your Family',
            foilTop: 'SHUBH VIVAH · 2027',
            foilMain: 'Scratch to Reveal the Dates',
            foilHint: 'Glide your finger or cursor across the gold seal',
            revealedTag: 'Save the Sacred Dates',
            revealedDates: '13, 14, 15 & 17 February 2027',
            hastMelapLabel: 'Hast Melap Muhurat',
            hastMelapDate: 'Monday, 15th Feb 2027 · 6:30 PM IST',
            hastMelapVenue: 'Bhavans Party Plot, Vadodara',
            blessingQuote: '“Your presence is our greatest gift, your blessings our greatest treasure.”',
            quickUnveil: 'Tap to Unveil',
            unveiledSuffix: '% Unveiled — Keep Scratching',
            saveAllDates: 'Save All Dates (.ics)',
            reseal: 'Reseal Card',
          };

  const guestLabel =
    guest && !guest.isGeneral && guest.names ? guest.names : copy.youFallback;

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    const box = containerRef.current;
    if (!canvas || !box) return;
    // Use UNTRANSFORMED layout dimensions (clientWidth/clientHeight), NOT getBoundingClientRect()
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w < 20 || h < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
    for (let i = 0; i < 420; i++) {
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
  }, [copy.foilHint, copy.foilMain, copy.foilTop, lang]);

  useEffect(() => {
    paintFoil();
    if ('fonts' in document) {
      document.fonts.ready.then(() => {
        if (!revealed) paintFoil();
      });
    }
    const box = containerRef.current;
    let ro = null;
    if (box && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!revealed) paintFoil();
      });
      ro.observe(box);
    }
    const onResize = () => {
      if (!revealed) paintFoil();
    };
    let orientTimer = null;
    const onOrientationChange = () => {
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(onResize, 180);
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange, { passive: true });
    return () => {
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
        ctx.clearRect(0, 0, sc.width, sc.height);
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
        s.alpha -= 0.022;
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

  const spawnSparks = (x, y, count = 7) => {
    const colors = ['#fff3c4', '#f4d88a', '#c89b3c', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 2.8;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.1,
        size: 1.2 + Math.random() * 2.4,
        alpha: 0.95,
        color: colors[i % colors.length],
      });
    }
    startSparkLoopRef.current();
  };

  const checkProgress = () => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16;
    let total = 0;
    for (let i = 3; i < data.length; i += 4 * step) {
      total++;
      if (data[i] < 120) cleared++;
    }
    const pct = total ? Math.round((cleared / total) * 100) : 0;
    setPercent(pct);
    if (pct >= 48) {
      setRevealed(true);
      playRevealSparkle();
      const box = containerRef.current;
      if (box) {
        spawnSparks(box.clientWidth / 2, box.clientHeight / 2, 55);
      }
    }
  };

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const box = containerRef.current;
    if (!canvas || !box || revealed) return;
    const rect = box.getBoundingClientRect();
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!rect.width || !rect.height || !w || !h) return;
    // Normalized mapping stays accurate even while ScrollStage3D tilts/scales the card in 3D
    const x = ((clientX - rect.left) / rect.width) * w;
    const y = ((clientY - rect.top) / rect.height) * h;
    const dpr = canvas.width / w;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 52;

    if (lastPointRef.current) {
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    lastPointRef.current = { x, y };
    spawnSparks(x, y, 5);

    moveCounterRef.current += 1;
    if (moveCounterRef.current % 6 === 0) checkProgress();
  };

  const handleReset = () => {
    setRevealed(false);
    setPercent(0);
    lastPointRef.current = null;
    window.requestAnimationFrame(() => paintFoil());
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
          className="mx-auto w-full max-w-[600px] overflow-hidden rounded-[28px] border border-[#c89b3c]/75 bg-gradient-to-br from-[#4a0d18] via-[#5c1020] to-[#32060f] p-2.5 royal-card-shadow"
        >
          <div
            ref={containerRef}
            className="relative w-full select-none overflow-hidden rounded-[20px]"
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
                  exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.65, ease: 'easeOut' } }}
                  onPointerDown={(e) => {
                    isDrawingRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    lastPointRef.current = null;
                    scratchAt(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawingRef.current) return;
                    scratchAt(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => {
                    isDrawingRef.current = false;
                    lastPointRef.current = null;
                    checkProgress();
                  }}
                  onPointerCancel={() => {
                    isDrawingRef.current = false;
                    lastPointRef.current = null;
                  }}
                  className="absolute inset-0 z-10 block h-full w-full cursor-crosshair touch-none"
                />
              )}
            </AnimatePresence>

            {/* Gold Dust Sparkle Overlay */}
            <canvas
              ref={sparkCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 block h-full w-full"
            />
          </div>
        </GlowCard>
      </ScrollStage3D>

      {/* Action Bar below Scratch Card */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!revealed ? (
          <button
            type="button"
            onClick={() => {
              setRevealed(true);
              setPercent(100);
              playRevealSparkle();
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
              onClick={() => downloadAllEventsIcs(WEDDING_DAYS)}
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
