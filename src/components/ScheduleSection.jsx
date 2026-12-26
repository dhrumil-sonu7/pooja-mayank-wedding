import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarPlus,
  Check,
  Clock,
  Download,
  ExternalLink,
  Film,
  MapPin,
  Navigation,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { WEDDING_DAYS } from '../data/events';
import { buildGoogleCalendarUrl, downloadIcsFile } from '../utils/calendar';
import { useLanguage } from '../context/LanguageContext';
import { scrollToSection } from '../utils/scrollToSection';
import GlowCard from './GlowCard';
import ScrollStage3D from './ScrollStage3D';
import { CornerOrnament, GoldDivider, MandalaSvg, ScrollJourneyConnector } from './MandalaDecor';
import RitualIcon from './RitualIcon';

// Auto-discover per-day celebration videos dropped into assets/videos/
const uploadedVideos = import.meta.glob('../../assets/videos/*.{mp4,webm,mov}', {
  eager: true,
  import: 'default',
});

function resolveDayVideo(dayId) {
  const matchMap = {
    'day-1': ['day1-mehendi', 'day1_mehendi', 'day1', 'mehendi', 'mehndi'],
    'day-2': ['day2-rituals', 'day2_rituals', 'day2-manglik', 'day2_manglik', 'manglik', 'rituals'],
    'day-2-haldi': ['day2-haldi', 'day2_haldi', 'haldi'],
    'day-3': ['day3-wedding', 'day3_wedding', 'day3', 'wedding', 'shubh-vivah'],
    'day-4': ['day4-reception', 'day4_reception', 'day4', 'reception'],
  };
  const keys = matchMap[dayId] || [];
  for (const [path, url] of Object.entries(uploadedVideos)) {
    const filename = path.split('/').pop()?.toLowerCase() || '';
    if (filename.includes('namaste')) continue;
    if (keys.some((k) => filename.includes(k))) {
      return url;
    }
  }
  return null;
}

const DAY_THEMES = {
  'day-1': {
    headerBg: 'from-[#164234] via-[#1E5643] to-[#13382C]',
    badgeClass: 'bg-[#164234]/10 text-[#164234] border-[#1E5643]/35',
    cardSurface: 'bg-[#FFFDF8] bg-card-silk',
    accentIconBg: 'bg-[#164234]/10 text-[#164234] border-[#1E5643]/40',
    timePill: 'bg-[#164234] text-[#FAF4E8]',
    primaryBtn: 'bg-[#164234] hover:bg-[#1E5643] border-[#164234]',
    chapterLabel: 'Chapter I · Mehendi & Vivah Khel',
    videoFileHint: 'day1-mehendi.mp4',
    videoTitle: 'Mehendi & Vivah Khel Highlight Reel',
    videoBg: 'from-[#13382C] via-[#1E5643] to-[#0E2920]',
    dayWord: 'Day One',
    sanskritWhisper: 'शुभारम्भ · मंगल गीत',
    glowColor: 'rgba(46, 133, 101, 0.72)',
    glowSecondary: 'rgba(200, 155, 60, 0.45)',
    borderTint: 'rgba(46, 133, 101, 0.22)',
  },
  'day-2': {
    headerBg: 'from-[#9A4209] via-[#C25B0C] to-[#8C3906]',
    badgeClass: 'bg-[#B45309]/10 text-[#9A3412] border-[#D97706]/40',
    cardSurface: 'bg-[#FFFDF8] bg-card-silk',
    accentIconBg: 'bg-[#B45309]/10 text-[#9A3412] border-[#D97706]/45',
    timePill: 'bg-[#9A3412] text-[#FAF4E8]',
    primaryBtn: 'bg-[#9A3412] hover:bg-[#B45309] border-[#9A3412]',
    chapterLabel: 'Chapter II · Sacred Rituals',
    videoFileHint: 'day2-rituals.mp4',
    videoTitle: 'Manglik Prasang & Sacred Rituals Highlight Reel',
    videoBg: 'from-[#8C3906] via-[#B45309] to-[#6D2B04]',
    dayWord: 'Day Two · Part I · Sacred Rituals',
    sanskritWhisper: 'वक्रतुण्ड महाकाय',
    glowColor: 'rgba(217, 119, 6, 0.72)',
    glowSecondary: 'rgba(244, 216, 138, 0.48)',
    borderTint: 'rgba(217, 119, 6, 0.22)',
  },
  'day-2-haldi': {
    headerBg: 'from-[#784A04] via-[#9C6506] to-[#6B4003]',
    badgeClass: 'bg-[#A16207]/12 text-[#784A04] border-[#CA8A04]/50',
    cardSurface: 'bg-[#FFFDF8] bg-card-silk',
    accentIconBg: 'bg-[#A16207]/12 text-[#784A04] border-[#CA8A04]/50',
    timePill: 'bg-[#784A04] text-[#FAF4E8]',
    primaryBtn: 'bg-[#784A04] hover:bg-[#9C6506] border-[#784A04]',
    chapterLabel: 'Chapter II · Haldi Carnival',
    videoFileHint: 'day2-haldi.mp4',
    videoTitle: 'Haldi Carnival Highlight Reel',
    videoBg: 'from-[#6B4003] via-[#9C6506] to-[#4D2E02]',
    dayWord: 'Day Two · Part II · Evening Glow',
    sanskritWhisper: 'हरिद्रा मंगलम्',
    glowColor: 'rgba(202, 138, 4, 0.78)',
    glowSecondary: 'rgba(244, 216, 138, 0.52)',
    borderTint: 'rgba(202, 138, 4, 0.24)',
  },
  'day-3': {
    headerBg: 'from-[#4A0D18] via-[#7A162A] to-[#3B0812]',
    badgeClass: 'bg-[#7A162A]/10 text-[#7A162A] border-[#C89B3C]/50',
    cardSurface: 'bg-[#FFFDF8] bg-card-silk',
    accentIconBg: 'bg-[#7A162A]/10 text-[#7A162A] border-[#C89B3C]/60',
    timePill: 'bg-[#5C1020] text-[#FAF4E8]',
    primaryBtn: 'bg-[#5C1020] hover:bg-[#7A162A] border-[#5C1020]',
    chapterLabel: 'Chapter III · Shubh Vivah',
    videoFileHint: 'day3-wedding.mp4',
    videoTitle: 'Shubh Vivah & Hast Melap Highlight Reel',
    videoBg: 'from-[#3B0812] via-[#661224] to-[#26040B]',
    dayWord: 'Day Three · The Sacred Union',
    sanskritWhisper: 'शिवाय गौरीवदनाब्जवृन्द सूर्याय',
    glowColor: 'rgba(200, 155, 60, 0.8)',
    glowSecondary: 'rgba(122, 22, 42, 0.52)',
    borderTint: 'rgba(200, 155, 60, 0.26)',
  },
  'day-4': {
    headerBg: 'from-[#0D1833] via-[#1F386E] to-[#0B142B]',
    badgeClass: 'bg-[#162952]/10 text-[#132245] border-[#1F386E]/35',
    cardSurface: 'bg-[#FFFDF8] bg-card-silk',
    accentIconBg: 'bg-[#162952]/10 text-[#132245] border-[#1F386E]/40',
    timePill: 'bg-[#132245] text-[#FAF4E8]',
    primaryBtn: 'bg-[#132245] hover:bg-[#1F386E] border-[#132245]',
    chapterLabel: 'Chapter IV · Wedding Reception',
    videoFileHint: 'day4-reception.mp4',
    videoTitle: 'Wedding Reception Highlight Reel',
    videoBg: 'from-[#0D1833] via-[#1F386E] to-[#081024]',
    dayWord: 'Day Four · Grand Finale',
    sanskritWhisper: 'सदा सौभाग्यवती भव',
    glowColor: 'rgba(200, 155, 60, 0.75)',
    glowSecondary: 'rgba(31, 56, 110, 0.52)',
    borderTint: 'rgba(31, 56, 110, 0.2)',
  },
};

const DAY_VIDEO_ASPECTS = {
  'day-1': '1968 / 1440',
  'day-2': '2208 / 1440',
  'day-2-haldi': '1968 / 1440',
  'day-3': '2032 / 1440',
  'day-4': '1936 / 1440',
};

function DayVideoSlot({ dayId, theme, locDay, tSchedule }) {
  const videoUrl = resolveDayVideo(dayId);
  const slotRef = useRef(null);
  const videoRef = useRef(null);
  const inViewRef = useRef(false);
  const userPausedRef = useRef(false);
  const [shouldMount, setShouldMount] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [videoAspect, setVideoAspect] = useState(DAY_VIDEO_ASPECTS[dayId] || '4 / 3');

  useEffect(() => {
    userPausedRef.current = userPaused;
  }, [userPaused]);

  const tryPlay = () => {
    const v = videoRef.current;
    if (!v || !inViewRef.current || userPausedRef.current) return;
    v.defaultMuted = true;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('webkit-playsinline', 'true');
    v.setAttribute('x-webkit-airplay', 'deny');
    const p = v.play();
    if (p && typeof p.then === 'function') {
      p.then(() => setPlaying(true)).catch(() => {});
    } else {
      setPlaying(true);
    }
  };

  // Preload ahead of arrival (650px) and keep mounted while nearby (1200px) so slight scrolling never flashes black.
  // Unmount cleanly beyond 1200px to stay well under iOS WebKit's GPU video surface limit.
  useEffect(() => {
    const el = slotRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      inViewRef.current = true;
      return undefined;
    }

    const loadObs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setShouldMount(true);
        }
      },
      { rootMargin: '650px 0px 650px 0px', threshold: 0.01 },
    );

    const keepAliveObs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (!entry.isIntersecting) {
          setShouldMount(false);
          setFrameReady(false);
          setPlaying(false);
        }
      },
      { rootMargin: '1200px 0px 1200px 0px', threshold: 0.01 },
    );

    const playObs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inViewRef.current = entry.isIntersecting;
        const v = videoRef.current;
        if (entry.isIntersecting) {
          setShouldMount(true);
          if (!userPausedRef.current) tryPlay();
        } else if (v && !v.paused) {
          v.pause();
          setPlaying(false);
        }
      },
      { rootMargin: '80px 0px 80px 0px', threshold: 0.01 },
    );

    loadObs.observe(el);
    keepAliveObs.observe(el);
    playObs.observe(el);
    return () => {
      loadObs.disconnect();
      keepAliveObs.disconnect();
      playObs.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Ensure newly mounted <video> immediately sets iOS inline/muted flags and plays if already in view
  useEffect(() => {
    const v = videoRef.current;
    if (!shouldMount || !v) return;
    v.defaultMuted = true;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('webkit-playsinline', 'true');
    v.setAttribute('x-webkit-airplay', 'deny');
    if (v.readyState >= 2) {
      setFrameReady(true);
    }
    if (inViewRef.current && !userPausedRef.current) {
      tryPlay();
    }
  }, [shouldMount]); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      userPausedRef.current = false;
      setUserPaused(false);
      v.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      userPausedRef.current = true;
      setUserPaused(true);
      v.pause();
      setPlaying(false);
    }
  };

  const handleVideoMetadata = (e) => {
    const v = e.currentTarget;
    if (v.videoWidth > 0 && v.videoHeight > 0) {
      setVideoAspect(`${v.videoWidth} / ${v.videoHeight}`);
    }
    if (v.readyState >= 2) {
      setFrameReady(true);
    }
  };

  const handleVideoReady = (e) => {
    const v = e.currentTarget;
    if (v.videoWidth > 0 && v.videoHeight > 0) {
      setVideoAspect(`${v.videoWidth} / ${v.videoHeight}`);
    }
    setFrameReady(true);
    if (inViewRef.current && !userPausedRef.current && v.paused) {
      tryPlay();
    }
  };

  return (
    <motion.div
      ref={slotRef}
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="mt-6 mx-auto w-full max-w-2xl rounded-2xl p-1.5 bg-gradient-to-br from-[#F4D88A]/80 via-[#C89B3C]/70 to-[#8C6219]/80 shadow-md"
    >
      {videoUrl ? (
        <div
          style={{ aspectRatio: videoAspect }}
          className={`relative w-full overflow-hidden rounded-[14px] bg-gradient-to-br ${theme.videoBg}`}
        >
          {/* Warm royal loading frame shown until the first video frame renders (never a black screen!) */}
          {!frameReady && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-[#FAF4E8]"
            >
              <MandalaSvg className="w-28 h-28 text-[#E8C97A]/22 animate-[spin-slow_24s_linear_infinite]" />
              <div className="absolute flex flex-col items-center gap-2">
                <Film className="w-6 h-6 text-[#F4D88A]/90 animate-pulse" />
                <p className="font-serif-royal text-base sm:text-lg font-medium text-[#F4D88A]/95">
                  {locDay?.videoTitle || theme.videoTitle}
                </p>
              </div>
            </div>
          )}

          {shouldMount && (
            <video
              ref={videoRef}
              src={videoUrl}
              muted
              autoPlay
              loop
              playsInline
              preload="auto"
              onLoadedMetadata={handleVideoMetadata}
              onLoadedData={handleVideoReady}
              onCanPlay={handleVideoReady}
              onPlaying={() => {
                setFrameReady(true);
                setPlaying(true);
              }}
              onPause={() => setPlaying(false)}
              className={`relative z-10 block w-full h-full object-contain transition-opacity duration-300 ${
                frameReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {shouldMount && frameReady && (
            <div className="absolute bottom-3 right-3 z-20">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? 'Pause video' : 'Play video'}
                className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-full bg-black/74 text-[#FAF4E8] border border-[#E8C97A]/50 hover:bg-black/88 transition-colors"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`relative aspect-[16/7] sm:aspect-[16/6] w-full overflow-hidden rounded-[14px] bg-gradient-to-br ${theme.videoBg} flex flex-col items-center justify-center px-4 py-5 text-center text-[#FAF4E8]`}
        >
          {/* Animated Mandala Watermark inside Video Stage */}
          <motion.div
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute w-56 h-56 text-[#E8C97A]/16"
          >
            <MandalaSvg className="w-full h-full" />
          </motion.div>

          <motion.div
            animate={{ scale: [1, 1.07, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#E8C97A]/65 bg-white/15"
          >
            <Film className="w-5 h-5 text-[#F4D88A]" aria-hidden="true" />
          </motion.div>

          <p className="relative z-10 mt-2.5 font-serif-royal text-lg sm:text-xl font-semibold text-[#F4D88A]">
            {locDay?.videoTitle || theme.videoTitle}
          </p>
          <p className="relative z-10 mt-1 text-[11px] sm:text-xs text-[#FAF4E8]/80 max-w-md">
            {tSchedule.videoDropPrefix}{' '}
            <code className="rounded bg-black/30 px-1.5 py-0.5 text-[#F4D88A]">
              assets/videos/{theme.videoFileHint}
            </code>{' '}
            {tSchedule.videoDropSuffix}
          </p>
        </div>
      )}
    </motion.div>
  );
}

function ScrollDayCard({ day, index, openCalMenuId, setOpenCalMenuId, downloadedId, onDownloadIcs, tSchedule }) {
  const theme = DAY_THEMES[day.id] || DAY_THEMES['day-1'];
  const locDay = tSchedule.days[day.id];
  const swing = index % 2 === 0 ? 'left' : 'right';

  return (
    <ScrollStage3D id={day.id} depth="gentle" swing={swing} className="scroll-mt-24">
      <div>
        <GlowCard
          tiltStrength={2.0}
          glowColor={theme.glowColor}
          glowSecondary={theme.glowSecondary}
          borderTint={theme.borderTint}
          ambientGlow={theme.glowColor}
          className={`relative rounded-[30px] ${theme.cardSurface} royal-card-shadow overflow-hidden border border-[#C89B3C]/65`}
        >
        <article>
        {/* Top Royal Chapter Banner with Split Wing Motion */}
        <div
          className={`relative bg-gradient-to-r ${theme.headerBg} px-5 py-5 sm:px-8 sm:py-6 text-center border-b-2 border-[#E8C97A]/85 overflow-hidden`}
        >
          <motion.div
            initial={{ x: -34, opacity: 0.25 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center justify-center gap-2.5"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 sm:px-4 py-1 text-[9.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.2em] text-[#F4D88A] border border-[#E8C97A]/55">
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{theme.dayWord}</span>
            </span>
            <span className="font-sanskrit text-xs sm:text-sm text-[#FAF4E8]/85">
              {theme.sanskritWhisper}
            </span>
          </motion.div>

          <motion.h3
            initial={{ x: 34, opacity: 0.25 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 font-display text-2xl sm:text-4xl uppercase text-[#FAF4E8] tracking-[0.04em] leading-[1.2]"
          >
            {locDay?.dayLabel || day.dayLabel}: {locDay?.title || day.title}
          </motion.h3>
          <p className="mt-1.5 font-editorial text-lg sm:text-xl font-semibold text-[#F4D88A]">
            {locDay?.fullDate || day.fullDate}
          </p>
        </div>

        {/* Card Body */}
        <div className="relative p-5 sm:p-9">
          <div className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-[#C89B3C]/35" />
          <CornerOrnament className="pointer-events-none absolute top-3.5 left-3.5 w-8 h-8 text-[#C89B3C]" />
          <CornerOrnament className="pointer-events-none absolute top-3.5 right-3.5 w-8 h-8 text-[#C89B3C]" flipX />
          <CornerOrnament className="pointer-events-none absolute bottom-3.5 left-3.5 w-8 h-8 text-[#C89B3C]" flipY />
          <CornerOrnament className="pointer-events-none absolute bottom-3.5 right-3.5 w-8 h-8 text-[#C89B3C]" flipX flipY />

          <div className="relative z-10">
            {/* Vibe / Intro */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.55 }}
              className="text-center border-b border-[#C89B3C]/25 pb-6"
            >
              <span
                className={`inline-block rounded-full border px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.15em] ${theme.badgeClass}`}
              >
                {locDay?.subtitle || day.subtitle}
              </span>
              <p className="mt-3.5 mx-auto max-w-2xl font-sans-clean text-sm sm:text-base text-[#321016]/90 leading-relaxed">
                {locDay?.vibe || day.vibe}
              </p>
            </motion.div>

            {/* Dedicated Per-Day Celebration Video Showcase */}
            <DayVideoSlot dayId={day.id} theme={theme} locDay={locDay} tSchedule={tSchedule} />

            {/* Staggered Scroll-Triggered Ritual Timeline */}
            <div className="mt-7 relative">
              <div
                aria-hidden="true"
                className="absolute left-5 sm:left-6 top-3 bottom-3 w-px bg-gradient-to-b from-[#C89B3C]/80 via-[#C89B3C]/45 to-transparent"
              />

              <ul className="space-y-3.5 sm:space-y-4">
                {day.events.map((ev, evIdx) => {
                  const locEv = locDay?.events?.[ev.id];
                  return (
                  <motion.li
                    key={ev.id}
                    initial={{ opacity: 0, x: evIdx % 2 === 0 ? -28 : 28, scale: 0.96 }}
                    whileInView={{ opacity: 1, x: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.55,
                      delay: evIdx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative flex items-start gap-3.5 sm:gap-5 pl-1"
                  >
                    <motion.div
                      whileHover={{ scale: 1.12, rotate: 6 }}
                      className={`relative z-10 flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border shadow-sm ${theme.accentIconBg} bg-[#FFFDF8]`}
                    >
                      <RitualIcon type={ev.icon} className="w-4 h-4 sm:w-5 sm:h-5" />
                    </motion.div>

                    <div className="flex-1 rounded-2xl border border-[#C89B3C]/35 bg-[#FFFDF8]/95 px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-xs hover:border-[#C89B3C]/80 transition-colors">
                      <div>
                        <h4 className="font-serif-royal text-xl font-bold text-[#2B1116]">
                          {locEv?.name || ev.name}
                        </h4>
                        <p className="text-sm text-[#4A252A]">{locEv?.note || ev.note}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold shadow-xs ${theme.timePill}`}
                      >
                        <Clock className="w-3.5 h-3.5 text-[#F4D88A]" aria-hidden="true" />
                        <span>{locEv?.time || ev.time}</span>
                      </span>
                    </div>
                  </motion.li>
                  );
                })}
              </ul>
            </div>

            {/* Venue & Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-8 rounded-2xl border border-[#C89B3C]/50 bg-[#FAF2E2]/90 p-4 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7A162A]/12 text-[#7A162A]">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9E7322]">
                    {tSchedule.venueLabel} · {locDay?.dayLabel || day.dayLabel}
                  </p>
                  <p className="font-serif-royal text-xl font-bold text-[#2B1116]">
                    {locDay?.venueName || day.venueName}
                  </p>
                  <p className="text-sm text-[#4A252A] leading-relaxed">
                    {locDay?.venueAddress || day.venueAddress}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <a
                  href={day.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`cursor-pointer flex-1 inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold text-[#FAF4E8] transition-all shadow-sm hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B3C] ${theme.primaryBtn}`}
                >
                  <Navigation className="w-4 h-4 text-[#F4D88A]" aria-hidden="true" />
                  <span>{tSchedule.getDirections}</span>
                </a>

                <div className="relative flex-1">
                  <button
                    type="button"
                    aria-expanded={openCalMenuId === day.id}
                    onClick={() => setOpenCalMenuId((prev) => (prev === day.id ? null : day.id))}
                    className="w-full cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl border border-[#C89B3C] bg-[#FFFDF8] px-4 py-3 text-xs sm:text-sm font-semibold text-[#4A0D18] hover:bg-[#FAF4E8] transition-colors shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B3C]"
                  >
                    {downloadedId === day.id ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        <span>{tSchedule.calendarDownloaded}</span>
                      </>
                    ) : (
                      <>
                        <CalendarPlus className="w-4 h-4 text-[#9E7322]" aria-hidden="true" />
                        <span>{tSchedule.addToCalendar(locDay?.calendarLabel || locDay?.dayLabel || day.dayLabel)}</span>
                      </>
                    )}
                  </button>

                  <AnimatePresence>
                    {openCalMenuId === day.id && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.18 }}
                        className="mt-2 sm:absolute sm:right-0 sm:left-0 sm:bottom-full sm:mb-2 z-20 rounded-xl border border-[#C89B3C]/70 bg-[#FFFDF8] p-2 shadow-xl space-y-1.5"
                      >
                        <p className="px-2.5 pt-1 text-[11px] font-medium text-[#694348]">
                          {day.shortDate} 2027 · {day.calendar.timeSummary}
                        </p>
                        <a
                          href={buildGoogleCalendarUrl(day.calendar)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setOpenCalMenuId(null)}
                          className="cursor-pointer flex items-center justify-between rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-[#2B1116] hover:bg-[#FAF4E8] transition-colors"
                        >
                          <span>{tSchedule.googleCalendar}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#9E7322]" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onDownloadIcs(day)}
                          className="w-full cursor-pointer flex items-center justify-between rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-[#2B1116] hover:bg-[#FAF4E8] transition-colors text-left"
                        >
                          <span>{tSchedule.downloadIcs}</span>
                          <Download className="w-3.5 h-3.5 text-[#9E7322]" aria-hidden="true" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
        </article>
        </GlowCard>
      </div>
    </ScrollStage3D>
  );
}

const JOURNEY_STEPS = [
  { id: 'hero', label: 'Invite' },
  { id: 'day-1', label: 'Day 1' },
  { id: 'day-2', label: 'Day 2' },
  { id: 'day-3', label: 'Day 3' },
  { id: 'day-4', label: 'Day 4' },
  { id: 'blessings', label: 'Blessings' },
  { id: 'rsvp', label: 'RSVP' },
];

export default function ScheduleSection() {
  const { lang, t } = useLanguage();
  const [openCalMenuId, setOpenCalMenuId] = useState(null);
  const [downloadedId, setDownloadedId] = useState(null);
  const [activeStep, setActiveStep] = useState('hero');
  const [showRail, setShowRail] = useState(false);

  useEffect(() => {
    let raf = 0;
    const checkRailVisibility = () => {
      raf = 0;
      const heroEl = document.getElementById('hero');
      if (!heroEl) {
        setShowRail(true);
        return;
      }
      const next = heroEl.getBoundingClientRect().top < window.innerHeight * 0.85;
      setShowRail((prev) => (prev === next ? prev : next));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(checkRailVisibility);
    };
    checkRailVisibility();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveStep(entry.target.id === 'day-2-haldi' ? 'day-2' : entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.05 },
    );

    const observedIds = [...JOURNEY_STEPS.map((s) => s.id), 'day-2-haldi'];
    for (const id of observedIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleDownloadIcs = (day) => {
    downloadIcsFile(day.calendar, day.id);
    setDownloadedId(day.id);
    setOpenCalMenuId(null);
    setTimeout(() => setDownloadedId(null), 2600);
  };

  const floatingChapterRail = (
    <nav
      aria-label="Wedding celebration chapters"
      className={`fixed bottom-4 left-2 right-[4.25rem] sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-40 sm:w-auto flex items-center justify-between sm:justify-center gap-0 sm:gap-1 rounded-full border border-[#C89B3C]/70 bg-[#32060F]/96 px-1 sm:px-2 py-1 sm:py-1.5 text-[clamp(7.5px,2.05vw,10.5px)] sm:text-[11px] font-semibold text-[#FAF4E8] shadow-[0_12px_32px_rgba(0,0,0,0.35)] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-all duration-300 ${
        showRail ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-6 pointer-events-none'
      }`}
    >
      {JOURNEY_STEPS.map((step) => {
        const isCurrent = activeStep === step.id;
        return (
          <button
            key={step.id}
            type="button"
            onClick={() => scrollToSection(step.id, step.id === 'blessings' ? 14 : 64)}
            className={`relative shrink-0 cursor-pointer touch-manipulation rounded-full px-1 sm:px-3.5 py-1 transition-colors ${
              isCurrent ? 'text-[#2B1116]' : 'text-[#FAF4E8]/80 hover:text-[#F4D88A]'
            }`}
          >
            {isCurrent && (
              <motion.span
                layoutId="floatingChapterPill"
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-r from-[#C89B3C] via-[#F4D88A] to-[#C89B3C]"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{t.schedule.nav[step.id]}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <section id="schedule" className="relative z-10 py-6 sm:py-10 px-4">
      {/* Portal floating bottom chapter bar outside #schedule stacking context so #blessings & #rsvp never cover it */}
      {typeof document !== 'undefined' ? createPortal(floatingChapterRail, document.body) : floatingChapterRail}

      <div className="mx-auto max-w-4xl">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-6 sm:mb-8"
        >
          <p className="font-serif-royal text-xs sm:text-sm uppercase tracking-[0.28em] text-[#9E7322] font-semibold">
            {t.schedule.eyebrow}
          </p>
          <h2
            className={`gold-shimmer-text mt-2 ${
              lang === 'en'
                ? 'font-display text-3xl sm:text-5xl tracking-[0.06em] px-4 py-1'
                : 'font-display text-3xl sm:text-5xl font-bold leading-snug py-1'
            }`}
          >
            {t.schedule.heading}
          </h2>
          <p className="mt-1 font-serif-royal italic text-base sm:text-lg text-[#694348]">
            {t.schedule.subheading}
          </p>
          <GoldDivider className="mt-4" />
        </motion.div>

        {/* Scroll Journey: Day 1 -> Day 2 Rituals -> Day 2 Haldi Carnival -> Day 3 -> Day 4 -> Blessings */}
        <div>
          {WEDDING_DAYS.map((day, idx) => (
            <React.Fragment key={day.id}>
              <ScrollDayCard
                day={day}
                index={idx}
                openCalMenuId={openCalMenuId}
                setOpenCalMenuId={setOpenCalMenuId}
                downloadedId={downloadedId}
                onDownloadIcs={handleDownloadIcs}
                tSchedule={t.schedule}
              />

              {day.id === 'day-1' && <ScrollJourneyConnector label={t.schedule.connectors.toDay2} />}
              {day.id === 'day-2' && <ScrollJourneyConnector label={t.schedule.connectors.toHaldi} />}
              {day.id === 'day-2-haldi' && <ScrollJourneyConnector label={t.schedule.connectors.toDay3} />}
              {day.id === 'day-3' && <ScrollJourneyConnector label={t.schedule.connectors.toDay4} />}
              {day.id === 'day-4' && <ScrollJourneyConnector label={t.schedule.connectors.toBlessings} />}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
