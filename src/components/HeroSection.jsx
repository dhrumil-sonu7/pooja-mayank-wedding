import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { CalendarHeart, ChevronDown, HeartHandshake, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import bridePhoto from '../../assets/images/bride.jpeg';
import groomPhoto from '../../assets/images/groom.jpeg';
import couplePhotoDefault from '../../assets/images/couple.jpeg';
import {
  formatInvitedCities,
  formatInvitedDates,
  getAllowedDates,
  getFilteredWeddingDays,
} from '../data/events';
import { useLanguage } from '../context/LanguageContext';
import { scrollToSection } from '../utils/scrollToSection';
import GlowCard from './GlowCard';
import ScrollStage3D from './ScrollStage3D';
import { CornerOrnament, FloralToran, GoldDivider, MandalaSvg } from './MandalaDecor';

// Optional override if user adds assets/images/couple-photo.(jpg|jpeg|png|webp)
const customCouplePhotos = import.meta.glob('../../assets/images/couple-photo.*', {
  eager: true,
  import: 'default',
});
const couplePhoto = Object.values(customCouplePhotos)[0] || couplePhotoDefault;

const TARGET_DATE_MS = new Date('2027-02-15T18:30:00+05:30').getTime();

function getTimeRemaining() {
  const diff = Math.max(0, TARGET_DATE_MS - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: diff === 0 };
}

function LiveCountdownUnit({ value, label, pad = 2 }) {
  const formatted = pad > 0 ? String(value).padStart(pad, '0') : String(value);

  return (
    <div className="flex flex-col items-center rounded-xl border border-[#C89B3C]/55 bg-[#FFFDF8] px-2.5 py-2 sm:px-4 sm:py-2.5 shadow-xs min-w-[58px] sm:min-w-[74px]">
      <div className="relative h-7 sm:h-9 w-full overflow-hidden flex items-center justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={formatted}
            initial={{ y: 14, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -14, opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="block font-serif-royal text-2xl sm:text-3xl font-bold text-[#4A0D18] tabular-nums leading-none"
          >
            {formatted}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 block text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A162A]">
        {label}
      </span>
    </div>
  );
}

function GoldenHeartIcon({ filled = false, className = 'w-5 h-5' }) {
  const gradId = `goldHeart-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6C3" />
          <stop offset="50%" stopColor="#F4D88A" />
          <stop offset="100%" stopColor="#C89B3C" />
        </linearGradient>
      </defs>
      <path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill={filled ? `url(#${gradId})` : 'none'}
        stroke={`url(#${gradId})`}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const WeddingCountdown = React.memo(function WeddingCountdown({ tHero }) {
  const [countdown, setCountdown] = useState(getTimeRemaining);

  useEffect(() => {
    const id = setInterval(() => {
      setCountdown(getTimeRemaining());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mt-6">
      <div className="inline-flex items-center gap-2 mb-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A162A]">
        <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
        <span>
          {countdown.isPast ? tHero.countdownStarted : tHero.countdownLive}
        </span>
      </div>

      {!countdown.isPast && (
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <LiveCountdownUnit value={countdown.days} label={tHero.days} pad={0} />
          <span className="font-serif-royal text-xl font-bold text-[#9E7322]" aria-hidden="true">:</span>
          <LiveCountdownUnit value={countdown.hours} label={tHero.hours} />
          <span className="font-serif-royal text-xl font-bold text-[#9E7322]" aria-hidden="true">:</span>
          <LiveCountdownUnit value={countdown.minutes} label={tHero.mins} />
          <span className="font-serif-royal text-xl font-bold text-[#9E7322]" aria-hidden="true">:</span>
          <LiveCountdownUnit value={countdown.seconds} label={tHero.secs} />
        </div>
      )}
    </div>
  );
});

export default function HeroSection({ guest, onReplayWelcome }) {
  const { lang, t } = useLanguage();
  const allowedDates = React.useMemo(() => getAllowedDates(guest), [guest]);
  const visibleDays = React.useMemo(() => getFilteredWeddingDays(guest), [guest]);
  const firstDayId = visibleDays[0]?.id || 'day-3';
  const heroDatesBadge = React.useMemo(
    () => formatInvitedDates(allowedDates, lang),
    [allowedDates, lang],
  );
  const heroCityBadge = React.useMemo(
    () => formatInvitedCities(allowedDates, lang, true),
    [allowedDates, lang],
  );
  const [liked, setLiked] = useState(false);
  const [heartPulseKey, setHeartPulseKey] = useState(0);
  const [heartBursts, setHeartBursts] = useState([]);
  const [photoHeartKey, setPhotoHeartKey] = useState(0);
  const heroRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  // Keep opacity at 1 through 0..0.82 to avoid flattening the entire card subtree while scrolling through portraits
  const cardScale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);
  const cardRotateX = useTransform(scrollYProgress, [0, 1], [0, -7]);
  const cardY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const cardOpacity = useTransform(scrollYProgress, [0, 0.82, 1], [1, 1, 0.5]);
  const coupleZoom = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const heroMandalaRotate = useTransform(scrollYProgress, [0, 1], [0, 180]);

  const portraitCopy =
    lang === 'gu'
      ? {
          brideTag: 'કન્યા પક્ષ · વડોદરા',
          brideFirst: 'પૂજા',
          brideFull: 'પૂજા સોમાની',
          daughterOf: 'સૌ. કાં. સુપુત્રી',
          brideParents: 'શ્રીમતી સ્વાતિબેન સોમાની અને શ્રી પુરુષોત્તમભાઈ સોમાની',
          brideNote: 'ભાઈ ધ્રુમિલ સોમાની (સોનુ) અને સમસ્ત સોમાની પરિવારના અનંત વહાલ અને જય શ્રી કૃષ્ણ સાથે.',
          groomTag: 'વર પક્ષ · ગાંધીનગર',
          groomFirst: 'મયંક',
          groomFull: 'મયંક ચોકસી',
          sonOf: 'ચિરંજીવી સુપુત્ર',
          groomParents: 'શ્રીમતી સ્વાતિબેન ચોકસી અને શ્રી પરિમલભાઈ ચોકસી',
          groomNote: 'સરળ સ્વભાવ, સાચા હૃદયની હૂંફ અને હસતા ચહેરા માટે જાણીતો, મેહુલ ચોકસી તથા સમસ્ત ચોકસી પરિવારના અનંત વહાલ અને આશીર્વાદ સાથે.',
        }
      : lang === 'hi'
        ? {
            brideTag: 'वधू पक्ष · वडोदरा',
            brideFirst: 'पूजा',
            brideFull: 'पूजा सोमानी',
            daughterOf: 'सौ. कां. सुपुत्री',
            brideParents: 'श्रीमती स्वाति सोमानी एवं श्री पुरुषोत्तम सोमानी',
            brideNote: 'भाई ध्रुमिल सोमानी (सोनू) और पूरे सोमानी परिवार के ढेरों स्नेह एवं जय श्री कृष्ण के साथ।',
            groomTag: 'वर पक्ष · गांधीनगर',
            groomFirst: 'मयंक',
            groomFull: 'मयंक चोकसी',
            sonOf: 'चिरंजीव सुपुत्र',
            groomParents: 'श्रीमती स्वाति चोकसी एवं श्री परिमल चोकसी',
            groomNote: 'सरल स्वभाव, सच्चे दिल की गर्माहट और मीठी मुस्कान के लिए जाना जाने वाला, मेहुल चोकसी और पूरे चोकसी परिवार के ढेरों स्नेह एवं आशीर्वाद के साथ।',
          }
        : {
            brideTag: 'The Bride · Vadodara',
            brideFirst: 'Pooja',
            brideFull: 'Pooja Somani',
            daughterOf: 'Beloved Daughter of',
            brideParents: 'Mrs. Swati Somani & Mr. Purshottam Somani',
            brideNote: 'Raised with loud laughter, quiet strength, and the endless love of brother Dhrumil (Sonu) and the Somani family.',
            groomTag: 'The Groom · Gandhinagar',
            groomFirst: 'Mayank',
            groomFull: 'Mayank Chokshi',
            sonOf: 'Beloved Son of',
            groomParents: 'Mrs. Swati Chokshi & Mr. Parimal Chokshi',
            groomNote: 'Known for his easy smile, steady heart, and quiet warmth, surrounded by the love of Mehul Chokshi and the entire Chokshi family.',
          };

  const spawnGoldenHearts = () => {
    const batchId = Date.now() + Math.random();
    const particles = Array.from({ length: 12 }, (_, i) => ({
      id: `${batchId}-${i}`,
      x: (Math.random() - 0.5) * 110,
      y: -(55 + Math.random() * 95),
      scale: 0.65 + Math.random() * 0.8,
      rotate: (Math.random() - 0.5) * 44,
      delay: i * 0.03,
      dur: 0.85 + Math.random() * 0.45,
    }));
    setHeartBursts((prev) => [...prev.slice(-48), ...particles]);
    setTimeout(() => {
      setHeartBursts((prev) => prev.filter((p) => !String(p.id).startsWith(String(batchId))));
    }, 1500);
  };

  const handleHeartButtonClick = () => {
    setLiked(true);
    setHeartPulseKey((k) => k + 1);
    spawnGoldenHearts();
  };

  const handlePhotoDoubleTap = () => {
    setLiked(true);
    setHeartPulseKey((k) => k + 1);
    setPhotoHeartKey((k) => k + 1);
    spawnGoldenHearts();
  };

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative overflow-clip pt-5 pb-4 sm:pt-8 sm:pb-6 px-4"
    >
      {/* Scroll-Driven Circular Mandala Behind Hero */}
      <motion.div
        aria-hidden="true"
        style={{ rotate: heroMandalaRotate, transform: 'translateZ(0)', willChange: 'transform' }}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] sm:w-[820px] sm:h-[820px] text-[#C89B3C]/26"
      >
        <MandalaSvg className="w-full h-full" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* Top Personalized Welcome Badge + Replay Welcome */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-wrap items-center justify-center gap-2.5 mb-5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C89B3C]/70 bg-[#FFFDF8]/95 px-4 py-1.5 text-sm font-medium text-[#4A0D18] shadow-sm">
            <Sparkles className="w-4 h-4 text-[#C89B3C]" aria-hidden="true" />
            {guest.isGeneral || !guest.names ? (
              <span className="font-semibold text-[#3D0813]">{t.hero.warmestWelcomeGeneral}</span>
            ) : (
              <span>
                {t.hero.warmestWelcome}{' '}
                <strong className="font-semibold text-[#3D0813]">{guest.names}</strong>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onReplayWelcome}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-[#C89B3C]/50 bg-[#FFFDF8]/90 px-3.5 py-1.5 text-xs font-medium text-[#4A1C24] hover:text-[#3D0813] hover:border-[#C89B3C] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.hero.replayWelcome}</span>
          </button>
        </motion.div>

        {/* Royal Palace Arch Invitation Card (GPU-friendly scroll 3D; countdown & glow rings isolated) */}
        <motion.div
          style={{
            transformPerspective: 1400,
            scale: cardScale,
            rotateX: cardRotateX,
            y: cardY,
            opacity: cardOpacity,
            transformOrigin: '50% 42%',
            willChange: 'transform, opacity',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <GlowCard
            tiltStrength={0}
            sheen
            glowColor="rgba(244, 216, 138, 0.78)"
            glowSecondary="rgba(122, 22, 42, 0.42)"
            borderTint="rgba(200, 155, 60, 0.22)"
            ambientGlow="rgba(200, 155, 60, 0.28)"
            className="relative rounded-[30px] bg-[#FAF2E2] bg-card-silk royal-card-shadow overflow-hidden border border-[#C89B3C]/60"
          >
          {/* Top Maroon Velvet Crest Strip + Swaying Toran */}
          <div className="relative bg-gradient-to-r from-[#3D0813] via-[#661224] to-[#3D0813] px-4 pt-3 pb-7 text-center border-b-2 border-[#C89B3C]">
            <p className="font-serif-royal text-[11px] sm:text-xs uppercase tracking-[0.32em] text-[#F4D88A] font-semibold">
              {t.hero.crestTitle}
            </p>
            <FloralToran className="absolute -bottom-5 left-0 right-0" />
          </div>

          <div className="relative px-5 pt-10 pb-9 sm:px-10 sm:pt-12 sm:pb-12">
            {/* Decorative Inner Border & Corner Ornaments */}
            <div className="pointer-events-none absolute inset-3 rounded-[22px] border border-[#C89B3C]/45" />
            <CornerOrnament className="pointer-events-none absolute top-4 left-4 w-9 h-9 text-[#C89B3C]" />
            <CornerOrnament className="pointer-events-none absolute top-4 right-4 w-9 h-9 text-[#C89B3C]" flipX />
            <CornerOrnament className="pointer-events-none absolute bottom-4 left-4 w-9 h-9 text-[#C89B3C]" flipY />
            <CornerOrnament className="pointer-events-none absolute bottom-4 right-4 w-9 h-9 text-[#C89B3C]" flipX flipY />

            <div className="relative z-10 mx-auto max-w-3xl text-center">
              {/* Hosts — Mobile-First Large, Crisp & High-Contrast */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.15 }}
                className="mx-auto max-w-2xl rounded-2xl bg-[#FFFDF8]/72 px-4 py-3 sm:px-6 sm:py-4 shadow-[0_2px_16px_rgba(255,253,248,0.85)]"
              >
                <p className="font-serif-royal text-xl sm:text-2xl md:text-[26px] font-bold text-[#3D0813] leading-snug">
                  {t.hero.hosts}
                </p>
                <p className="mt-1.5 font-serif-royal text-base sm:text-lg md:text-xl font-medium italic text-[#4A1C24] leading-relaxed">
                  {t.hero.requestLine}
                </p>
              </motion.div>

              <GoldDivider className="my-5" />

              {/* Individual Bride & Groom Arched Portrait Cards (f:\trial structure & Cinzel Decorative font style) */}
              <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-9">
                {/* Bride Portrait Card */}
                <ScrollStage3D depth="gentle" swing="left">
                  <GlowCard
                    tiltStrength={3}
                    glowColor="rgba(244, 216, 138, 0.85)"
                    glowSecondary="rgba(122, 22, 42, 0.45)"
                    borderTint="rgba(200, 155, 60, 0.24)"
                    ambientGlow="rgba(200, 155, 60, 0.26)"
                    className="h-full overflow-hidden rounded-[32px] border border-[#C89B3C]/60 bg-[#FFFDF8] bg-card-silk p-5 text-center shadow-[0_16px_38px_rgba(58,8,18,0.16)] sm:p-7"
                  >
                    {/* Sculpted Arch Photo Frame fitted specifically for bride.jpeg (GPU-cached, zero software clip-path!) */}
                    <div className="relative mx-auto w-full max-w-[340px] rounded-[220px_220px_26px_26px/150px_150px_26px_26px] border border-[#C89B3C]/65 bg-[#32060F] shadow-[0_14px_32px_rgba(58,8,18,0.2)]">
                      <div className="pointer-events-none absolute inset-[6px] z-20 rounded-[212px_212px_20px_20px/144px_144px_20px_20px] border border-[#F4D88A]/40" />
                      <div
                        className="relative aspect-[4/5] w-full overflow-hidden rounded-[219px_219px_25px_25px/149px_149px_25px_25px] bg-[#32060F]"
                        style={{
                          isolation: 'isolate',
                          contain: 'layout style paint',
                          transform: 'translateZ(0)',
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden',
                        }}
                      >
                        <img
                          src={bridePhoto}
                          alt={portraitCopy.brideFull}
                          loading="eager"
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_72%] [@media(hover:hover)]:transition-transform [@media(hover:hover)]:duration-[1100ms] [@media(hover:hover)]:ease-out [@media(hover:hover)]:hover:scale-[1.04]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#26040B]/88 via-[#26040B]/28 to-transparent"
                        />
                      </div>
                      <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-20 flex justify-center px-2">
                        <span className="inline-flex max-w-[94%] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E8C97A]/55 bg-[#32060F]/92 px-2.5 min-[390px]:px-3 py-1 text-[8px] min-[390px]:text-[9.5px] font-semibold uppercase tracking-[0.11em] min-[390px]:tracking-[0.2em] text-[#F4D88A] shadow-[0_4px_14px_rgba(0,0,0,0.35)]">
                          <Sparkles className="h-3 w-3 shrink-0" />
                          <span className="truncate">{portraitCopy.brideTag}</span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-6">
                      <h3
                        className={`text-3xl sm:text-4xl text-[#4A0D18] ${
                          lang === 'en'
                            ? 'font-portrait-display uppercase tracking-[0.04em]'
                            : 'font-serif-royal font-bold'
                        }`}
                      >
                        {portraitCopy.brideFirst}
                      </h3>
                      <p className="font-serif-royal mt-1 text-base italic text-[#7A162A]">
                        {portraitCopy.brideFull}
                      </p>
                      <div className="mx-auto my-4 h-px w-24 bg-gradient-to-r from-transparent via-[#C89B3C]/80 to-transparent" />
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#9E7322]">
                        {portraitCopy.daughterOf}
                      </p>
                      <p className="font-serif-royal mt-1 text-lg sm:text-xl font-semibold text-[#3D0813]">
                        {portraitCopy.brideParents}
                      </p>
                      <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-[#694348]">
                        {portraitCopy.brideNote}
                      </p>
                    </div>
                  </GlowCard>
                </ScrollStage3D>

                {/* Groom Portrait Card */}
                <ScrollStage3D depth="gentle" swing="right">
                  <GlowCard
                    tiltStrength={3}
                    glowColor="rgba(244, 216, 138, 0.85)"
                    glowSecondary="rgba(122, 22, 42, 0.45)"
                    borderTint="rgba(200, 155, 60, 0.24)"
                    ambientGlow="rgba(200, 155, 60, 0.26)"
                    className="h-full overflow-hidden rounded-[32px] border border-[#C89B3C]/60 bg-[#FFFDF8] bg-card-silk p-5 text-center shadow-[0_16px_38px_rgba(58,8,18,0.16)] sm:p-7"
                  >
                    {/* Matching Sculpted Arch Photo Frame fitted specifically for groom.jpeg (GPU-cached, zero software clip-path!) */}
                    <div className="relative mx-auto w-full max-w-[340px] rounded-[220px_220px_26px_26px/150px_150px_26px_26px] border border-[#C89B3C]/65 bg-[#32060F] shadow-[0_14px_32px_rgba(58,8,18,0.2)]">
                      <div className="pointer-events-none absolute inset-[6px] z-20 rounded-[212px_212px_20px_20px/144px_144px_20px_20px] border border-[#F4D88A]/40" />
                      <div
                        className="relative aspect-[4/5] w-full overflow-hidden rounded-[219px_219px_25px_25px/149px_149px_25px_25px] bg-[#32060F]"
                        style={{
                          isolation: 'isolate',
                          contain: 'layout style paint',
                          transform: 'translateZ(0)',
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden',
                        }}
                      >
                        <img
                          src={groomPhoto}
                          alt={portraitCopy.groomFull}
                          loading="eager"
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_72%] [@media(hover:hover)]:transition-transform [@media(hover:hover)]:duration-[1100ms] [@media(hover:hover)]:ease-out [@media(hover:hover)]:hover:scale-[1.04]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#26040B]/88 via-[#26040B]/28 to-transparent"
                        />
                      </div>
                      <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-20 flex justify-center px-2">
                        <span className="inline-flex max-w-[94%] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E8C97A]/55 bg-[#32060F]/92 px-2.5 min-[390px]:px-3 py-1 text-[8px] min-[390px]:text-[9.5px] font-semibold uppercase tracking-[0.11em] min-[390px]:tracking-[0.2em] text-[#F4D88A] shadow-[0_4px_14px_rgba(0,0,0,0.35)]">
                          <Sparkles className="h-3 w-3 shrink-0" />
                          <span className="truncate">{portraitCopy.groomTag}</span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-6">
                      <h3
                        className={`text-3xl sm:text-4xl text-[#4A0D18] ${
                          lang === 'en'
                            ? 'font-portrait-display uppercase tracking-[0.04em]'
                            : 'font-serif-royal font-bold'
                        }`}
                      >
                        {portraitCopy.groomFirst}
                      </h3>
                      <p className="font-serif-royal mt-1 text-base italic text-[#7A162A]">
                        {portraitCopy.groomFull}
                      </p>
                      <div className="mx-auto my-4 h-px w-24 bg-gradient-to-r from-transparent via-[#C89B3C]/80 to-transparent" />
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#9E7322]">
                        {portraitCopy.sonOf}
                      </p>
                      <p className="font-serif-royal mt-1 text-lg sm:text-xl font-semibold text-[#3D0813]">
                        {portraitCopy.groomParents}
                      </p>
                      <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-[#694348]">
                        {portraitCopy.groomNote}
                      </p>
                    </div>
                  </GlowCard>
                </ScrollStage3D>
              </div>

              <GoldDivider className="my-6" />

              {/* Featured Real Couple Photo Showcase */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.35 }}
                className="mx-auto max-w-lg"
              >
                <GlowCard
                  tiltStrength={2.2}
                  glowColor="rgba(244, 216, 138, 0.88)"
                  glowSecondary="rgba(122, 22, 42, 0.5)"
                  borderTint="rgba(244, 216, 138, 0.25)"
                  ambientGlow="rgba(200, 155, 60, 0.34)"
                  className="relative rounded-3xl p-2 bg-gradient-to-br from-[#F4D88A] via-[#C89B3C] to-[#8C6219] shadow-[0_20px_48px_rgba(58,8,18,0.25)]"
                >
                  <div className="overflow-hidden rounded-[20px] bg-[#3D0813]">
                    <div
                      onDoubleClick={handlePhotoDoubleTap}
                      className="relative overflow-hidden aspect-[4/3] bg-[#2D1418] select-none cursor-pointer"
                      title="Double-click to send love"
                    >
                      <motion.div style={{ scale: coupleZoom }} className="w-full h-full">
                        <img
                          src={couplePhoto}
                          alt="Pooja & Mayank together"
                          style={{
                            objectPosition: '50% 58%',
                            transform: 'scale(1.3)',
                            transformOrigin: '24% 50%',
                          }}
                          className="w-full h-full object-cover"
                        />
                      </motion.div>

                      {/* Instagram-style Center Golden Heart Pop on Double-Tap */}
                      <AnimatePresence>
                        {photoHeartKey > 0 && (
                          <motion.div
                            key={photoHeartKey}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{
                              scale: [0, 1.3, 0.92, 1.08, 0],
                              opacity: [0, 1, 1, 1, 0],
                            }}
                            transition={{ duration: 0.95, times: [0, 0.22, 0.4, 0.68, 1], ease: 'easeOut' }}
                            className="pointer-events-none absolute inset-0 flex items-center justify-center"
                          >
                            <GoldenHeartIcon
                              filled
                              className="w-24 h-24 drop-shadow-[0_8px_28px_rgba(244,216,138,0.85)]"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Dedicated High-Contrast Royal Nameplate Below Couple Photo + Interactive Like Heart */}
                    <div className="relative border-t-2 border-[#C89B3C] bg-gradient-to-r from-[#360711] via-[#5C1020] to-[#360711] px-4 py-3 sm:px-6 sm:py-3.5 flex items-center justify-between gap-3">
                      <div className="text-left">
                        <p
                          className={`text-[#FFF3C4] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${
                            lang === 'en'
                              ? 'font-script text-3xl sm:text-4xl leading-[1.28] pt-1 pb-0.5 pr-2'
                              : 'font-serif-royal text-2xl sm:text-3xl font-bold leading-snug'
                          }`}
                        >
                          {t.hero.coupleCaptionTitle}
                        </p>
                        <p className="mt-1 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#F4D88A]">
                          {t.hero.coupleCaptionSub}
                        </p>
                      </div>

                      {/* Interactive Instagram-style Golden Heart Button */}
                      <div className="relative shrink-0">
                        {/* Bursting Golden Hearts Layer */}
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
                          {heartBursts.map((h) => (
                            <motion.div
                              key={h.id}
                              initial={{ x: 0, y: 0, scale: 0.2, opacity: 1, rotate: 0 }}
                              animate={{
                                x: h.x,
                                y: h.y,
                                scale: [0.3, h.scale * 1.15, h.scale * 0.85],
                                opacity: [1, 1, 0],
                                rotate: h.rotate,
                              }}
                              transition={{ duration: h.dur, delay: h.delay, ease: 'easeOut' }}
                              className="absolute"
                            >
                              <GoldenHeartIcon
                                filled
                                className="w-5 h-5 drop-shadow-[0_2px_8px_rgba(244,216,138,0.85)]"
                              />
                            </motion.div>
                          ))}
                        </div>

                        <motion.button
                          type="button"
                          onClick={handleHeartButtonClick}
                          aria-label="Send golden love to couple photo"
                          title="Tap as many times as you like to shower golden hearts!"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.82 }}
                          className={`relative z-10 cursor-pointer flex h-11 w-11 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF3C4] ${
                            liked
                              ? 'border-[#FFF3C4] bg-[#C89B3C]/30 shadow-[0_0_20px_rgba(244,216,138,0.55)]'
                              : 'border-[#E8C97A]/60 bg-white/10 hover:bg-white/18'
                          }`}
                        >
                          <motion.span
                            key={heartPulseKey}
                            initial={heartPulseKey > 0 ? { scale: 0.72 } : false}
                            animate={heartPulseKey > 0 ? { scale: [0.72, 1.42, 0.92, 1.1, 1] } : { scale: 1 }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                            className="inline-flex items-center justify-center"
                          >
                            <GoldenHeartIcon filled={liked} className="w-6 h-6" />
                          </motion.span>
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </GlowCard>
              </motion.div>

              {/* Date & City Pills */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm font-medium text-[#5C1020]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF8] border border-[#C89B3C]/65 px-4 py-1.5 shadow-xs">
                  <CalendarHeart className="w-4 h-4 text-[#9E7322]" aria-hidden="true" />
                  <span>{heroDatesBadge}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF8] border border-[#C89B3C]/65 px-4 py-1.5 shadow-xs">
                  <MapPin className="w-4 h-4 text-[#9E7322]" aria-hidden="true" />
                  <span>{heroCityBadge}</span>
                </span>
              </div>

              {/* LIVE 1-Second Ticking Countdown (isolated component so ticks never re-render HeroSection) */}
              <WeddingCountdown tHero={t.hero} />

              {/* Subtle, Tasteful Blessings Callout + Scroll Prompt CTA */}
              <div className="mt-8 relative z-30 flex flex-col items-center gap-4">
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => scrollToSection('blessings', 14)}
                    className="cursor-pointer touch-manipulation inline-flex items-center gap-2 rounded-full border border-[#C89B3C]/75 bg-[#FFFDF8]/95 px-5 py-2.5 text-xs sm:text-sm font-semibold tracking-wide text-[#5C1020] shadow-[0_4px_16px_rgba(200,155,60,0.18)] hover:border-[#7A162A] hover:bg-[#5C1020] hover:text-[#FAF4E8] active:scale-[0.98] transition-all group"
                  >
                    <HeartHandshake
                      className="w-4 h-4 text-[#9E7322] group-hover:text-[#F4D88A] transition-colors"
                      aria-hidden="true"
                    />
                    <span>{t.hero.shareBlessingsBtn}</span>
                  </button>
                  <p className="mt-1.5 font-serif-royal italic text-xs sm:text-sm text-[#5C3A3F]">
                    {t.hero.shareBlessingsHint}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToSection(firstDayId, 64)}
                  className="cursor-pointer touch-manipulation inline-flex flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A162A] hover:text-[#4A0D18] transition-colors"
                >
                  <span>{t.hero.scrollPrompt}</span>
                  <motion.span
                    animate={{ y: [0, 6, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <ChevronDown className="w-5 h-5 text-[#9E7322]" aria-hidden="true" />
                  </motion.span>
                </button>
              </div>
            </div>
          </div>
          </GlowCard>
        </motion.div>
      </div>
    </section>
  );
}
