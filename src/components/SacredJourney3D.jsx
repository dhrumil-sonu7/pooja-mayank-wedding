import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent } from 'motion/react';
import { Bell, ChevronDown, Flower2, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { scrollToSection } from '../utils/scrollToSection';
import { playRevealSparkle, playTempleBell } from '../utils/templeChimes';

/**
 * Full-Screen Pinned 480vh Multi-Scene 3D Scroll Odyssey:
 *   0% -> 27%  : Whole Mount Kailash & Lake Mansarovar establishing shot
 *   22% -> 58% : Real Shiv & Parvati masked video with diya glow, halo waves & once-per-visit replay
 *   54% -> 86% : Real Lord Ganesha masked video with greeting pill, Abhaya Mudra glow,
 *                interactive Bell / Pushpa / Diya controls & once-per-visit replay
 *   82% -> 100%: Portal opening smoothly into this project's Royal Shubh Vivah Invitation
 *
 * Styled in this project's royal velvet maroon, antique gold, and ivory parchment palette & fonts.
 */
export default function SacredJourney3D({ guest, soundEnabled = true, active = true }) {
  const { t, lang } = useLanguage();
  const wrapperRef = useRef(null);
  const stageRef = useRef(null);
  const petalCanvasRef = useRef(null);
  const petalsRef = useRef([]);
  const lastSceneRef = useRef('kailash');
  const shivaChimedRef = useRef(false);
  const shivaHasPlayedRef = useRef(false);
  const shivaStartingRef = useRef(false);
  const shivaInRangeRef = useRef(false);
  const shivaVideoEndedRef = useRef(false);
  const shivaRetryCountRef = useRef(0);
  const shivaRetryTimerRef = useRef(0);
  const shivaPhaseRef = useRef('approach');
  const ganeshShowerRef = useRef(false);
  const ganeshHasPlayedRef = useRef(false);
  const ganeshStartingRef = useRef(false);
  const ganeshInRangeRef = useRef(false);
  const ganeshVideoEndedRef = useRef(false);
  const ganeshRetryCountRef = useRef(0);
  const ganeshRetryTimerRef = useRef(0);
  const ganeshPhaseRef = useRef('approach');

  const [activeScene, setActiveScene] = useState('kailash');
  const [stageInView, setStageInView] = useState(active);
  const [diyaLit, setDiyaLit] = useState(false);
  const [bellRings, setBellRings] = useState([]);
  const [blessedShiva, setBlessedShiva] = useState(false);
  const [shivaPhase, setShivaPhase] = useState('approach');
  const [ganeshPhase, setGaneshPhase] = useState('approach');
  const [shivaVideoState, setShivaVideoState] = useState('idle');
  const [ganeshVideoState, setGaneshVideoState] = useState('idle');
  const [shivaFrameReady, setShivaFrameReady] = useState(false);
  const [ganeshFrameReady, setGaneshFrameReady] = useState(false);

  const [hasShivaVideo, setHasShivaVideo] = useState(true);
  const [hasGaneshVideo, setHasGaneshVideo] = useState(true);
  const [videosAttached, setVideosAttached] = useState(active);
  const shivaVideoRef = useRef(null);
  const ganeshVideoRef = useRef(null);
  const shivaVideoElRef = useRef(null);
  const ganeshVideoElRef = useRef(null);

  const releaseDeityVideo = (el) => {
    if (!el) return;
    try {
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch {
      // ignore
    }
  };

  // Release ~70MB+ of iOS WebKit GPU video & alpha-mask surfaces SYNCHRONOUSLY when detached
  // (guards React.StrictMode so live connected <video> elements never lose src!).
  useEffect(() => {
    if (!videosAttached) {
      const prevShiva = shivaVideoElRef.current;
      const prevGanesh = ganeshVideoElRef.current;
      shivaVideoElRef.current = null;
      ganeshVideoElRef.current = null;
      queueMicrotask(() => {
        if (prevShiva && !prevShiva.isConnected) releaseDeityVideo(prevShiva);
        if (prevGanesh && !prevGanesh.isConnected) releaseDeityVideo(prevGanesh);
      });
      shivaStartingRef.current = false;
      shivaHasPlayedRef.current = false;
      shivaVideoEndedRef.current = false;
      ganeshStartingRef.current = false;
      ganeshHasPlayedRef.current = false;
      ganeshVideoEndedRef.current = false;
      if (shivaRetryTimerRef.current) {
        window.clearTimeout(shivaRetryTimerRef.current);
        shivaRetryTimerRef.current = 0;
      }
      if (ganeshRetryTimerRef.current) {
        window.clearTimeout(ganeshRetryTimerRef.current);
        ganeshRetryTimerRef.current = 0;
      }
      setShivaFrameReady(false);
      setGaneshFrameReady(false);
      return;
    }
    const prep = (el) => {
      if (!el) return;
      el.defaultMuted = true;
      el.muted = true;
      el.playsInline = true;
      el.setAttribute('webkit-playsinline', 'true');
      el.setAttribute('x-webkit-airplay', 'deny');
    };
    prep(shivaVideoRef.current);
    prep(ganeshVideoRef.current);
    if (shivaVideoRef.current?.readyState >= 2) setShivaFrameReady(true);
    if (ganeshVideoRef.current?.readyState >= 2) setGaneshFrameReady(true);
    if (shivaInRangeRef.current) playShivaOnce();
    if (ganeshInRangeRef.current) playGaneshOnce();
    // Safety catch: if a browser served a cached clip and skipped firing onLoadedData before listener attach
    const checkId = window.setInterval(() => {
      const sv = shivaVideoRef.current;
      const gv = ganeshVideoRef.current;
      if (sv && sv.readyState >= 2) setShivaFrameReady(true);
      if (gv && gv.readyState >= 2) setGaneshFrameReady(true);
      if ((!sv || sv.readyState >= 2) && (!gv || gv.readyState >= 2)) {
        window.clearInterval(checkId);
      }
    }, 200);
    return () => window.clearInterval(checkId);
  }, [videosAttached]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (shivaRetryTimerRef.current) window.clearTimeout(shivaRetryTimerRef.current);
      if (ganeshRetryTimerRef.current) window.clearTimeout(ganeshRetryTimerRef.current);
    };
  }, []);

  // Bulletproof 3-state viewport pin controller using cached layout bounds (zero forced layout during scroll!)
  const pinStateRef = useRef({ mode: 'init', vh: 0 });
  useEffect(() => {
    let wrapTop = 0;
    let wrapHeight = 0;
    let vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;

    const measure = () => {
      const wrap = wrapperRef.current;
      if (!wrap) return;
      const r = wrap.getBoundingClientRect();
      const sy = window.scrollY || document.documentElement.scrollTop || 0;
      wrapTop = r.top + sy;
      wrapHeight = r.height || wrap.offsetHeight;
      vh = window.innerHeight || document.documentElement.clientHeight || 800;
    };

    const syncPin = () => {
      const wrap = wrapperRef.current;
      const stage = stageRef.current;
      if (!wrap || !stage) return;

      if (!active) {
        if (pinStateRef.current.mode !== 'inactive') {
          pinStateRef.current = { mode: 'inactive', vh: 0 };
          stage.style.position = 'absolute';
          stage.style.top = '0px';
          stage.style.bottom = 'auto';
          stage.style.left = '0px';
          stage.style.right = '0px';
          stage.style.height = '100svh';
          setVideosAttached(false);
          setStageInView(false);
        }
        return;
      }

      if (wrapHeight === 0) measure();
      const sy = window.scrollY || document.documentElement.scrollTop || 0;
      const top = wrapTop - sy;
      const bottom = top + wrapHeight;
      const nextMode = top > 0 ? 'before' : bottom > vh ? 'fixed' : 'after';

      if (
        pinStateRef.current.mode === nextMode &&
        (nextMode === 'fixed' || pinStateRef.current.vh === vh)
      ) {
        return;
      }
      pinStateRef.current = { mode: nextMode, vh };
      setVideosAttached(nextMode !== 'after');
      setStageInView(nextMode !== 'after');

      if (nextMode === 'before') {
        stage.style.position = 'absolute';
        stage.style.top = '0px';
        stage.style.bottom = 'auto';
        stage.style.left = '0px';
        stage.style.right = '0px';
        stage.style.height = `${vh}px`;
        stage.style.pointerEvents = 'auto';
      } else if (nextMode === 'fixed') {
        stage.style.position = 'fixed';
        stage.style.top = '0px';
        stage.style.bottom = '0px';
        stage.style.left = '0px';
        stage.style.right = '0px';
        stage.style.height = 'auto';
        stage.style.pointerEvents = 'auto';
      } else {
        stage.style.position = 'absolute';
        stage.style.top = 'auto';
        stage.style.bottom = '0px';
        stage.style.left = '0px';
        stage.style.right = '0px';
        stage.style.height = `${vh}px`;
        stage.style.pointerEvents = 'none';
      }
    };

    const onResize = () => {
      measure();
      syncPin();
    };

    measure();
    syncPin();
    const ro =
      typeof ResizeObserver !== 'undefined' && wrapperRef.current
        ? new ResizeObserver(onResize)
        : null;
    if (ro && wrapperRef.current) ro.observe(wrapperRef.current);

    const vv = window.visualViewport;
    window.addEventListener('scroll', syncPin, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    vv?.addEventListener('resize', onResize, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', syncPin);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      vv?.removeEventListener('resize', onResize);
    };
  }, [active]);

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start start', 'end end'],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 145,
    damping: 28,
    restDelta: 0.0005,
  });

  // ----- Scene 1: Whole Kailash Parvat -----
  const kailashOpacity = useTransform(smooth, [0, 0.2, 0.28], [1, 0.92, 0]);
  const kailashScale = useTransform(smooth, [0, 0.28], [1.0, 1.5]);
  const kailashY = useTransform(smooth, [0, 0.28], ['0%', '-8%']);
  const kailashTextOpacity = useTransform(smooth, [0, 0.14, 0.23], [1, 0.95, 0]);
  const kailashTextY = useTransform(smooth, [0, 0.23], [0, -64]);
  const mistDriftX = useTransform(smooth, [0, 0.3], ['-4%', '8%']);

  // ----- Scene 2: Real Shiv & Parvati (3D approach -> generous settled dwell playing ONCE) -----
  const shivaOpacity = useTransform(smooth, [0.18, 0.26, 0.54, 0.61], [0, 1, 1, 0]);
  const shivaScale = useTransform(smooth, [0.18, 0.32, 0.54, 0.61], [0.7, 1.03, 1.03, 1.24]);
  const shivaRotX = useTransform(smooth, [0.18, 0.32, 0.54, 0.61], [14, 0, 0, -6]);
  const shivaRotY = useTransform(smooth, [0.18, 0.32, 0.54, 0.61], [-10, 0, 0, 4]);
  const shivaFlareOpacity = useTransform(smooth, [0.3, 0.4, 0.53, 0.59], [0, 1, 0.85, 0]);
  const shivaFlareScale = useTransform(smooth, [0.3, 0.48], [0.35, 2.2]);
  const shivaRayRot = useTransform(smooth, [0.18, 0.61], [0, 80]);
  const shivaTextOpacity = useTransform(smooth, [0.22, 0.3, 0.53, 0.6], [0, 1, 1, 0]);
  const shivaTextY = useTransform(smooth, [0.22, 0.32, 0.6], [40, 0, -34]);

  // ----- Scene 3: Real Lord Ganesha (3D approach -> generous settled dwell playing ONCE per visit) -----
  const ganeshOpacity = useTransform(smooth, [0.54, 0.62, 0.85, 0.92], [0, 1, 1, 0]);
  const ganeshScale = useTransform(smooth, [0.54, 0.66, 0.85, 0.92], [0.68, 1.03, 1.03, 1.24]);
  const ganeshRotY = useTransform(smooth, [0.54, 0.66, 0.85, 0.92], [-14, 0, 0, -6]);
  const ganeshGreetRock = useTransform(
    smooth,
    [0.6, 0.66, 0.71, 0.76, 0.81, 0.87],
    [0, -3.2, 3.2, -2.5, 2.0, 0],
  );
  const ganeshPalmFlareOpacity = useTransform(smooth, [0.62, 0.7, 0.82, 0.89], [0, 1, 0.95, 0]);
  const ganeshPalmFlareScale = useTransform(smooth, [0.62, 0.74, 0.84], [0.4, 1.55, 1.9]);
  const ganeshHaloRot = useTransform(smooth, [0.54, 0.92], [0, 115]);
  const ganeshTextOpacity = useTransform(smooth, [0.59, 0.67, 0.84, 0.91], [0, 1, 1, 0]);
  const ganeshTextY = useTransform(smooth, [0.59, 0.67], [30, 0]);

  // ----- Scene 4: Portal into Royal Wedding Invitation -----
  const portalOpacity = useTransform(smooth, [0.86, 0.93, 1], [0, 1, 1]);
  const portalScale = useTransform(smooth, [0.86, 0.97, 1], [0.84, 1.0, 1.02]);

  // Keep GPU video layers warm ahead of fade-in (no stutter on Ganesh entry!) while culling pointer events strictly
  const kailashVisibility = useTransform(smooth, (v) => (v > 0.34 ? 'hidden' : 'visible'));
  const shivaVisibility = useTransform(smooth, (v) => (v < 0.08 || v > 0.69 ? 'hidden' : 'visible'));
  const ganeshVisibility = useTransform(smooth, (v) => (v < 0.42 || v > 0.96 ? 'hidden' : 'visible'));
  const portalVisibility = useTransform(smooth, (v) => (v < 0.78 ? 'hidden' : 'visible'));
  const shivaTextPointerEvents = useTransform(smooth, (v) => (v >= 0.25 && v <= 0.57 ? 'auto' : 'none'));
  const ganeshTextPointerEvents = useTransform(smooth, (v) => (v >= 0.6 && v <= 0.89 ? 'auto' : 'none'));
  const portalPointerEvents = useTransform(smooth, (v) => (v >= 0.89 ? 'auto' : 'none'));

  // Pure GPU opacity tint overlay instead of animating backgroundColor (eliminates full-screen repaints!)
  const royalTintOpacity = useTransform(smooth, [0.78, 0.96], [0, 1]);

  const startPetalLoopRef = useRef(() => {});

  const spawnPetals = (amount = 42, mode = 'marigold') => {
    const c = petalCanvasRef.current;
    const w = c ? c.clientWidth || window.innerWidth : window.innerWidth;
    const colors =
      mode === 'gold'
        ? ['#f4d88a', '#e8c97a', '#fff3c4', '#c89b3c', '#ffffff']
        : ['#f5a623', '#ff701a', '#9a1b32', '#fff0cf', '#f4d88a'];
    for (let i = 0; i < amount; i++) {
      petalsRef.current.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 1.1,
        vy: 1.7 + Math.random() * 2.5,
        size: 5 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.09,
        sway: Math.random() * Math.PI * 2,
        alpha: 0.92,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    startPetalLoopRef.current();
  };

  useEffect(() => {
    const canvas = petalCanvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    let raf = 0;

    const tick = () => {
      raf = 0;
      if (petalsRef.current.length === 0) {
        if (canvas.width !== 0 || canvas.height !== 0) {
          canvas.width = 0;
          canvas.height = 0;
        }
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cssW = canvas.clientWidth || window.innerWidth;
      const cssH = canvas.clientHeight || window.innerHeight;
      const bufW = Math.round(cssW * dpr);
      const bufH = Math.round(cssH * dpr);
      if (canvas.width !== bufW || canvas.height !== bufH) {
        canvas.width = bufW;
        canvas.height = bufH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      const alive = [];
      for (const p of petalsRef.current) {
        p.sway += 0.04;
        p.x += p.vx + Math.sin(p.sway) * 0.9;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > cssH * 0.85) p.alpha -= 0.02;
        if (p.alpha > 0 && p.y < cssH + 30) {
          const c = Math.cos(p.rot) * dpr;
          const sn = Math.sin(p.rot) * dpr;
          ctx.globalAlpha = p.alpha;
          ctx.setTransform(c, sn, -sn, c, p.x * dpr, p.y * dpr);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
          ctx.fill();
          alive.push(p);
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      petalsRef.current = alive;
      if (alive.length > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    // Only run the canvas loop while petals are actively falling — zero idle CPU cost!
    startPetalLoopRef.current = () => {
      if (!raf && petalsRef.current.length > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    return () => {
      startPetalLoopRef.current = () => {};
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const triggerBell = () => {
    if (soundEnabled) playTempleBell();
    const id = Date.now();
    setBellRings((prev) => [...prev.slice(-2), id]);
    window.setTimeout(() => {
      setBellRings((prev) => prev.filter((item) => item !== id));
    }, 2000);
  };

  // Trigger Shiv-Parvati blessing video reliably once per scroll visit (never locks out during buffering!)
  const playShivaOnce = () => {
    const sv = shivaVideoRef.current;
    if (
      !sv ||
      !hasShivaVideo ||
      shivaHasPlayedRef.current ||
      shivaStartingRef.current ||
      shivaVideoEndedRef.current
    ) {
      return;
    }
    shivaStartingRef.current = true;
    sv.defaultMuted = true;
    sv.muted = true;
    sv.playsInline = true;
    sv.loop = false;
    sv.setAttribute('webkit-playsinline', 'true');
    try {
      if (sv.readyState >= 1 && sv.currentTime > 0.15) sv.currentTime = 0;
    } catch {
      // ignore if still buffering
    }
    const p = sv.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        shivaStartingRef.current = false;
        if (!shivaInRangeRef.current) {
          sv.pause();
          return;
        }
        shivaHasPlayedRef.current = true;
        setShivaVideoState('playing');
        setBlessedShiva(true);
        spawnPetals(38, 'gold');
        if (soundEnabled) playRevealSparkle();
      }).catch((err) => {
        shivaStartingRef.current = false;
        if (err?.name === 'NotAllowedError') {
          setShivaVideoState('tap-needed');
        }
        // AbortError / buffering errors stay unlocked so onCanPlay/scroll automatically retries!
      });
    } else {
      shivaStartingRef.current = false;
      shivaHasPlayedRef.current = true;
      setShivaVideoState('playing');
      setBlessedShiva(true);
    }
  };

  // Replay Shiv-Parvati blessing video from 0:00 on explicit button click
  const replayShiva = () => {
    const sv = shivaVideoRef.current;
    triggerBell();
    spawnPetals(46, 'gold');
    if (!sv || !hasShivaVideo) {
      setBlessedShiva(true);
      return;
    }
    shivaRetryCountRef.current = 0;
    shivaHasPlayedRef.current = false;
    shivaStartingRef.current = true;
    shivaVideoEndedRef.current = false;
    sv.defaultMuted = true;
    sv.muted = true;
    sv.playsInline = true;
    sv.loop = false;
    try {
      sv.pause();
      if (sv.readyState >= 1) sv.currentTime = 0;
    } catch {
      // ignore if metadata is still loading
    }
    const p = sv.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        shivaStartingRef.current = false;
        shivaHasPlayedRef.current = true;
        setShivaFrameReady(true);
        setShivaVideoState('playing');
        setBlessedShiva(true);
      }).catch((err) => {
        shivaStartingRef.current = false;
        if (err?.name === 'NotAllowedError') setShivaVideoState('tap-needed');
      });
    } else {
      shivaStartingRef.current = false;
      shivaHasPlayedRef.current = true;
      setShivaVideoState('playing');
      setBlessedShiva(true);
    }
  };

  // Replay Ganesh Ji greeting/blessing video from 0:00 on every explicit button click
  const replayGanesh = () => {
    const gv = ganeshVideoRef.current;
    setDiyaLit(true);
    if (soundEnabled) playRevealSparkle();
    spawnPetals(42, 'marigold');
    if (!gv || !hasGaneshVideo) return;
    ganeshRetryCountRef.current = 0;
    ganeshHasPlayedRef.current = false;
    ganeshStartingRef.current = true;
    ganeshVideoEndedRef.current = false;
    gv.defaultMuted = true;
    gv.muted = true;
    gv.playsInline = true;
    gv.loop = false;
    try {
      gv.pause();
      if (gv.readyState >= 1) gv.currentTime = 0;
    } catch {
      // ignore if metadata is still loading
    }
    const p = gv.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        ganeshStartingRef.current = false;
        ganeshHasPlayedRef.current = true;
        setGaneshFrameReady(true);
        setGaneshVideoState('playing');
      }).catch((err) => {
        ganeshStartingRef.current = false;
        if (err?.name === 'NotAllowedError') setGaneshVideoState('tap-needed');
      });
    } else {
      ganeshStartingRef.current = false;
      ganeshHasPlayedRef.current = true;
      setGaneshVideoState('playing');
    }
  };

  // Trigger Ganesh Ji greeting/blessing video reliably once per scroll visit (never locks out during buffering!)
  const playGaneshOnce = () => {
    const gv = ganeshVideoRef.current;
    if (
      !gv ||
      !hasGaneshVideo ||
      ganeshHasPlayedRef.current ||
      ganeshStartingRef.current ||
      ganeshVideoEndedRef.current
    ) {
      return;
    }
    ganeshStartingRef.current = true;
    gv.defaultMuted = true;
    gv.muted = true;
    gv.playsInline = true;
    gv.loop = false;
    gv.setAttribute('webkit-playsinline', 'true');
    try {
      if (gv.readyState >= 1 && gv.currentTime > 0.15) gv.currentTime = 0;
    } catch {
      // ignore if still buffering
    }
    const p = gv.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        ganeshStartingRef.current = false;
        if (!ganeshInRangeRef.current) {
          gv.pause();
          return;
        }
        ganeshHasPlayedRef.current = true;
        setGaneshVideoState('playing');
        spawnPetals(42, 'marigold');
        if (soundEnabled) playTempleBell();
      }).catch((err) => {
        ganeshStartingRef.current = false;
        if (err?.name === 'NotAllowedError') {
          setGaneshVideoState('tap-needed');
        }
      });
    } else {
      ganeshStartingRef.current = false;
      ganeshHasPlayedRef.current = true;
      setGaneshVideoState('playing');
    }
  };

  const handleShivaRetry = () => {
    const sv = shivaVideoRef.current;
    if (!sv || shivaRetryCountRef.current >= 2) {
      setHasShivaVideo(false);
      return;
    }
    shivaRetryCountRef.current += 1;
    shivaStartingRef.current = false;
    if (shivaRetryTimerRef.current) window.clearTimeout(shivaRetryTimerRef.current);
    shivaRetryTimerRef.current = window.setTimeout(() => {
      shivaRetryTimerRef.current = 0;
      const el = shivaVideoRef.current;
      if (!el) return;
      try {
        el.load();
      } catch {
        // ignore
      }
      if (shivaInRangeRef.current && !shivaVideoEndedRef.current) {
        playShivaOnce();
      }
    }, 350 * shivaRetryCountRef.current);
  };

  const handleGaneshRetry = () => {
    const gv = ganeshVideoRef.current;
    if (!gv || ganeshRetryCountRef.current >= 2) {
      setHasGaneshVideo(false);
      return;
    }
    ganeshRetryCountRef.current += 1;
    ganeshStartingRef.current = false;
    if (ganeshRetryTimerRef.current) window.clearTimeout(ganeshRetryTimerRef.current);
    ganeshRetryTimerRef.current = window.setTimeout(() => {
      ganeshRetryTimerRef.current = 0;
      const el = ganeshVideoRef.current;
      if (!el) return;
      try {
        el.load();
      } catch {
        // ignore
      }
      if (ganeshInRangeRef.current && !ganeshVideoEndedRef.current) {
        playGaneshOnce();
      }
    }, 350 * ganeshRetryCountRef.current);
  };

  useMotionValueEvent(smooth, 'change', (v) => {
    const next =
      v < 0.24 ? 'kailash' : v < 0.57 ? 'shiva' : v < 0.88 ? 'ganesh' : 'itinerary';

    if (next !== lastSceneRef.current) {
      lastSceneRef.current = next;
      setActiveScene(next);
    }

    const inShivaRange = v >= 0.19 && v <= 0.58;
    const inGaneshRange = v >= 0.52 && v <= 0.88;
    shivaInRangeRef.current = inShivaRange;
    ganeshInRangeRef.current = inGaneshRange;

    // Reset Shiv-Parvati ONLY once completely faded out (opacity === 0 at v < 0.14 or v > 0.62)
    if (v < 0.14 || v > 0.62) {
      if (
        shivaHasPlayedRef.current ||
        shivaStartingRef.current ||
        shivaVideoEndedRef.current ||
        shivaChimedRef.current
      ) {
        shivaHasPlayedRef.current = false;
        shivaStartingRef.current = false;
        shivaVideoEndedRef.current = false;
        shivaChimedRef.current = false;
        setShivaVideoState('idle');
        setBlessedShiva(false);
        const sv = shivaVideoRef.current;
        if (sv && hasShivaVideo) {
          sv.pause();
          try {
            if (sv.readyState >= 1 && sv.currentTime > 0.05) sv.currentTime = 0;
          } catch {
            // ignore
          }
        }
      }
    }

    // Reset Ganesh Ji ONLY once completely faded out (opacity === 0 at v < 0.49 or v > 0.93)
    if (v < 0.49 || v > 0.93) {
      if (
        ganeshHasPlayedRef.current ||
        ganeshStartingRef.current ||
        ganeshVideoEndedRef.current ||
        ganeshShowerRef.current
      ) {
        ganeshHasPlayedRef.current = false;
        ganeshStartingRef.current = false;
        ganeshVideoEndedRef.current = false;
        ganeshShowerRef.current = false;
        setGaneshVideoState('idle');
        const gv = ganeshVideoRef.current;
        if (gv && hasGaneshVideo) {
          gv.pause();
          try {
            if (gv.readyState >= 1 && gv.currentTime > 0.05) gv.currentTime = 0;
          } catch {
            // ignore
          }
        }
      }
    }

    // Start shiv-parvati-blessing.mp4 right as Shiv-Parvati begins fading in (zero frozen-poster -> video jump!)
    if (inShivaRange) {
      playShivaOnce();
      if (!shivaChimedRef.current) {
        shivaChimedRef.current = true;
        if (!hasShivaVideo) {
          setBlessedShiva(true);
          spawnPetals(42, 'gold');
          if (soundEnabled) playRevealSparkle();
        }
      }
    }

    // Start ganesh-greeting.mp4 right as Ganesh Ji begins fading in (zero frozen-poster -> video jump!)
    if (inGaneshRange) {
      playGaneshOnce();
      if (!ganeshShowerRef.current) {
        ganeshShowerRef.current = true;
        if (!hasGaneshVideo) {
          spawnPetals(48, 'marigold');
          if (soundEnabled) playTempleBell();
        }
      }
    }

    const nextShivaPhase = v >= 0.28 ? 'blessed' : 'approach';
    if (nextShivaPhase !== shivaPhaseRef.current) {
      shivaPhaseRef.current = nextShivaPhase;
      setShivaPhase(nextShivaPhase);
    }
    const nextGaneshPhase = v >= 0.62 ? 'greeting' : 'approach';
    if (nextGaneshPhase !== ganeshPhaseRef.current) {
      ganeshPhaseRef.current = nextGaneshPhase;
      setGaneshPhase(nextGaneshPhase);
    }
  });

  const jumpToProgress = (frac) => {
    const wrap = wrapperRef.current;
    if (!wrap) return;
    const wrapTop = wrap.getBoundingClientRect().top + window.scrollY;
    const top = wrapTop + (wrap.offsetHeight - window.innerHeight) * frac;
    if (window.__lenis && typeof window.__lenis.scrollTo === 'function') {
      window.__lenis.scrollTo(top, { duration: 1.0 });
    } else {
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const guestGreeting = guest ? t.welcome.greetingFor(guest) : t.hero.warmestWelcomeGeneral;

  const labels =
    lang === 'gu'
      ? {
          kailashMantra: 'ૐ નમઃ શિવાય',
          kailashTitle: 'કૈલાશ પર્વત',
          kailashSub: 'શિવ અને પાર્વતીના આશીર્વાદ લેવા નીચે સ્ક્રોલ કરો',
          shivaBadge: 'અધ્યાય ૧ · શિવ અને પાર્વતીના આશીર્વાદ',
          shivaTitle: 'હર હર મહાદેવ',
          shivaSub: 'ભગવાન શિવ અને માતા પાર્વતીના ચરણોમાં વંદન: આપ સૌના ઘરમાં અખંડ શાંતિ, પ્રેમ અને સૌભાગ્ય બની રહે',
          shivaBlessed: '✨ દિવ્ય આશીર્વાદ પ્રાપ્ત',
          shivaPlaying: '✨ દિવ્ય આશીર્વાદ પ્રાપ્ત થઈ રહ્યા છે…',
          shivaTap: 'શિવ અને પાર્વતીના આશીર્વાદ માટે નીચે ટૅપ કરો',
          shivaScroll: '↓ આશીર્વાદ લેવા સ્ક્રોલ કરો',
          shivaBtn: 'શિવ અને પાર્વતીના આશીર્વાદ મેળવો',
          shivaBtnAgain: 'ફરી આશીર્વાદ લો',
          ganeshMantra: 'વક્રતુંડ મહાકાય સૂર્યકોટિ સમપ્રભ',
          ganeshHi: '🙏 નમસ્તે! ગણપતિ બાપ્પા આપનું સ્વાગત કરે છે',
          ganeshTitle: 'શ્રી ગણેશ જી',
          ganeshSub: 'દરેક શુભ આરંભના પ્રથમ સ્વામી, વિઘ્નહર્તાને વંદન કરી આપ સૌને અમારા આંગણે આવકારીએ છીએ',
          ganeshEnded: '🙏 ગણપતિ બાપ્પા આપ સૌને આશીર્વાદ આપે છે!',
          ganeshPlaying: '✨ ગણપતિ બાપ્પાના આશીર્વાદ પ્રાપ્ત થઈ રહ્યા છે…',
          ganeshTap: 'ગણપતિ બાપ્પાના આશીર્વાદ માટે નીચે ટૅપ કરો',
          ganeshScroll: '↓ દર્શન માટે નીચે સ્ક્રોલ કરો',
          ringBell: 'ઘંટ વગાડો',
          offerPushpa: 'પુષ્પ અર્પણ',
          ganeshAgain: 'ફરી આશીર્વાદ લો',
          portalTag: 'કંકુપત્રીનો પ્રારંભ',
          portalTitle: 'પૂજા અને મયંકના શુભ વિવાહનું આમંત્રણ',
          portalBtn: 'નિમંત્રણમાં પ્રવેશ કરો',
          nav: ['કૈલાશ', 'શિવ અને પાર્વતી', 'ગણેશ જી', 'નિમંત્રણ'],
          mobileCues: [
            'શિવ અને પાર્વતીના દર્શન માટે નીચે સ્ક્રોલ કરો',
            'ગણેશ જી માટે વધુ નીચે સ્ક્રોલ કરો',
            'નિમંત્રણ ખોલવા વધુ નીચે સ્ક્રોલ કરો',
          ],
        }
      : lang === 'hi'
        ? {
            kailashMantra: 'ॐ नमः शिवाय',
            kailashTitle: 'कैलाश पर्वत',
            kailashSub: 'शिव और पार्वती के आशीर्वाद लेने हेतु नीचे स्क्रॉल करें',
            shivaBadge: 'अध्याय १ · शिव और पार्वती का आशीर्वाद',
            shivaTitle: 'हर हर महादेव',
            shivaSub: 'भगवान शिव एवं माता पार्वती के पावन चरणों में नमन: आपके परिवार में सदा शांति, स्नेह और सौभाग्य बना रहे',
            shivaBlessed: '✨ दिव्य आशीर्वाद प्राप्त',
            shivaPlaying: '✨ दिव्य आशीर्वाद प्राप्त हो रहे हैं…',
            shivaTap: 'शिव और पार्वती के आशीर्वाद हेतु नीचे टैप करें',
            shivaScroll: '↓ आशीर्वाद हेतु स्क्रॉल करें',
            shivaBtn: 'शिव और पार्वती का आशीर्वाद प्राप्त करें',
            shivaBtnAgain: 'पुनः आशीर्वाद प्राप्त करें',
            ganeshMantra: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ',
            ganeshHi: '🙏 नमस्ते! गणपति बप्पा आपका स्वागत करते हैं',
            ganeshTitle: 'श्री गणेश जी',
            ganeshSub: 'हर शुभ शुरुआत के प्रथम स्वामी, विघ्नहर्ता को प्रणाम कर हम आपको अपने आँगन में आमंत्रित करते हैं',
            ganeshEnded: '🙏 गणपति बप्पा आपको व आपके परिवार को आशीर्वाद देते हैं!',
            ganeshPlaying: '✨ गणपति बप्पा के आशीर्वाद प्राप्त हो रहे हैं…',
            ganeshTap: 'गणपति बप्पा के आशीर्वाद हेतु नीचे टैप करें',
            ganeshScroll: '↓ दर्शन हेतु नीचे स्क्रॉल करें',
            ringBell: 'घंटी बजाएँ',
            offerPushpa: 'पुष्प अर्पित करें',
            ganeshAgain: 'पुनः आशीर्वाद लें',
            portalTag: 'विवाह उत्सव प्रारंभ',
            portalTitle: 'पूजा और मयंक के शुभ विवाह का निमंत्रण',
            portalBtn: 'निमंत्रण में प्रवेश करें',
            nav: ['कैलाश', 'शिव और पार्वती', 'गणेश जी', 'निमंत्रण'],
            mobileCues: [
              'शिव और पार्वती के दर्शन हेतु नीचे स्क्रॉल करें',
              'गणेश जी के लिए और नीचे स्क्रॉल करें',
              'निमंत्रण के लिए और नीचे स्क्रॉल करें',
            ],
          }
        : {
            kailashMantra: 'Om Namah Shivay',
            kailashTitle: 'Kailash Parvat',
            kailashSub: 'Scroll gently to seek the blessings of Shiv and Parvati',
            shivaBadge: 'Act I · Blessings of Shiva & Parvati',
            shivaTitle: 'Har Har Mahadev',
            shivaSub:
              'Before a single drum beats or lamp is lit, we bow before Lord Shiva and Maa Parvati, asking for quiet grace over Pooja, Mayank, and everyone gathering here.',
            shivaBlessed: '✨ Divine Blessings Bestowed',
            shivaPlaying: '✨ Receiving divine blessings…',
            shivaTap: 'Tap below to receive Shiv and Parvati’s blessings',
            shivaScroll: '↓ Scroll to receive blessings',
            shivaBtn: 'Receive Shiv & Parvati Blessings',
            shivaBtnAgain: 'Shower Blessings Again',
            ganeshMantra: 'Vakratunda Mahakaya Suryakoti Samaprabha',
            ganeshHi: '🙏 Hi! Ganpati Bappa Welcomes You',
            ganeshTitle: 'Shri Ganesh Ji',
            ganeshSub:
              'The remover of obstacles raises his hand in quiet welcome, blessing every path that brings our families together this February.',
            ganeshEnded: '🙏 Ganpati Bappa blesses you and your family!',
            ganeshPlaying: '✨ Receiving Ganpati Bappa’s blessings…',
            ganeshTap: 'Tap below to receive Ganpati Bappa’s blessings',
            ganeshScroll: '↓ Scroll closer to receive darshan',
            ringBell: 'Ring Bell',
            offerPushpa: 'Offer Pushpa',
            ganeshAgain: 'Blessings Again',
            portalTag: 'Entering the Celebration',
            portalTitle: 'The Shubh Vivah Invitation',
            portalBtn: 'Enter Invitation',
            nav: ['Kailash', 'Shiv & Parvati', 'Ganesh Ji', 'Invite'],
            mobileCues: [
              'Scroll down for Shiv & Parvati',
              'Keep scrolling down for Ganesh Ji',
              'Keep scrolling down for the invite',
            ],
          };

  return (
    <section
      id="sacred-journey"
      ref={wrapperRef}
      className="relative z-10 h-[640svh] w-full bg-[#120206]"
    >
      <div
        ref={stageRef}
        style={{ backgroundColor: '#0e0205', touchAction: 'pan-y' }}
        className="absolute inset-x-0 top-0 z-0 h-[100svh] w-full overflow-hidden [perspective:1600px]"
      >
        {/* GPU-composited royal maroon portal background fade (replaces repaint-heavy backgroundColor tween!) */}
        <motion.div
          aria-hidden="true"
          style={{
            opacity: royalTintOpacity,
            willChange: stageInView ? 'opacity' : 'auto',
            transform: 'translateZ(0)',
          }}
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,#4a0d18_0%,#26040b_68%,#180207_100%)]"
        />
        {/* Persistent Fluttering Petal & Gold Shower inside sticky stage */}
        <canvas
          ref={petalCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full"
        />

        {/* Expanding Bell Shockwave Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden"
        >
          {bellRings.map((id) => (
            <span
              key={id}
              className="animate-blessing-ripple absolute h-64 w-64 rounded-full border-2 border-[#f4d88a]/85"
            />
          ))}
        </div>

        {/* ==================== SCENE 1: ENTIRE KAILASH PARVAT ==================== */}
        <motion.div
          style={{
            opacity: kailashOpacity,
            visibility: kailashVisibility,
            scale: kailashScale,
            y: kailashY,
            willChange: stageInView ? 'transform, opacity' : 'auto',
          }}
          className="absolute inset-0 z-0"
        >
          <img
            src="/assets/art/kailash-parvat-panorama.jpg"
            alt="Mount Kailash and Lake Mansarovar"
            className="h-full w-full object-cover object-center"
          />
          {/* Subtle royal maroon-gold twilight vignette harmonizing with site palette */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(50,6,15,0.12)_22%,rgba(28,4,10,0.72)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#120206] via-[#26040b]/55 to-transparent" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{ x: mistDriftX, opacity: kailashOpacity, willChange: stageInView ? 'transform, opacity' : 'auto' }}
          className="pointer-events-none absolute inset-x-[-10%] bottom-0 z-[1] h-72 bg-[radial-gradient(ellipse_at_50%_100%,rgba(244,216,138,0.22)_0%,rgba(244,216,138,0.08)_40%,transparent_72%)]"
        />

        <motion.div
          style={{ opacity: kailashTextOpacity, y: kailashTextY }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-64 w-[min(92vw,700px)] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(20,3,8,0.52)_0%,transparent_70%)]"
          />
          <p className="relative font-sanskrit text-xs sm:text-sm tracking-[0.3em] text-[#f4d88a] [text-shadow:0_2px_10px_rgba(0,0,0,0.85)]">
            {labels.kailashMantra}
          </p>
          <h1
            className={`relative gold-foil-text-light mt-2 ${
              lang === 'en'
                ? 'font-display text-4xl sm:text-6xl lg:text-7xl tracking-[0.06em] px-4 py-1'
                : 'font-display text-4xl sm:text-6xl lg:text-7xl font-bold'
            }`}
          >
            {labels.kailashTitle}
          </h1>
          <p className="relative font-serif-royal mt-2 max-w-lg text-lg italic text-[#faf2e2]/95 [text-shadow:0_2px_14px_rgba(0,0,0,0.9)] sm:text-2xl">
            {guestGreeting}
          </p>
          <p className="relative mt-5 inline-flex items-center gap-2 rounded-full border border-[#e8c97a]/55 bg-[#26040b]/88 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f4d88a]">
            <ChevronDown className="h-3.5 w-3.5 animate-bounce" />
            {labels.kailashSub}
          </p>
        </motion.div>

        {/* ==================== SCENE 2: REAL PAINTED SHIV & PARVATI ==================== */}
        <motion.div
          style={{
            opacity: shivaOpacity,
            visibility: shivaVisibility,
            scale: shivaScale,
            rotateX: shivaRotX,
            rotateY: shivaRotY,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: stageInView ? 'transform, opacity' : 'auto',
          }}
          className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center px-4 pb-24 pt-4 md:px-6 md:py-0 [@media(orientation:landscape)_and_(max-height:540px)]:pb-12 [@media(orientation:landscape)_and_(max-height:540px)]:pt-4"
        >
          {/* Rotating Golden-Maroon Celestial Ray Halo behind Shiv-Parvati (radial-masked, zero blur-2xl pass!) */}
          <motion.div
            aria-hidden="true"
            style={{
              rotate: shivaRayRot,
              willChange: stageInView ? 'transform' : 'auto',
              transform: 'translateZ(0)',
              maskImage: 'radial-gradient(circle, #000 0%, rgba(0,0,0,0.68) 38%, rgba(0,0,0,0.2) 58%, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(circle, #000 0%, rgba(0,0,0,0.68) 38%, rgba(0,0,0,0.2) 58%, transparent 72%)',
            }}
            className="absolute h-[400px] w-[400px] rounded-full bg-[conic-gradient(from_0deg,rgba(200,155,60,0.28),transparent_25deg,rgba(244,216,138,0.28)_50deg,transparent_78deg,rgba(122,22,42,0.3)_120deg,transparent_150deg,rgba(244,216,138,0.26)_200deg,transparent_240deg,rgba(200,155,60,0.26)_300deg,transparent_340deg)] sm:h-[640px] sm:w-[640px] lg:h-[780px] lg:w-[780px]"
          />

          <div className="relative flex max-w-6xl flex-col items-center justify-center gap-2 sm:gap-5 lg:flex-row lg:gap-12 [@media(orientation:landscape)_and_(max-height:540px)]:flex-row [@media(orientation:landscape)_and_(max-height:540px)]:gap-6">
            <motion.div
              animate={stageInView ? { y: [0, -5, 0] } : undefined}
              transition={{ repeat: Infinity, duration: 6.8, ease: 'easeInOut' }}
              style={{ willChange: stageInView ? 'transform' : 'auto', transform: 'translateZ(0)' }}
              className="relative w-[min(80vw,calc((100svh-295px)/1.226),420px)] sm:w-[min(64vw,calc((100svh-295px)/1.226),480px)] lg:w-[min(46vw,calc((100svh-72px)/1.226),620px)] [@media(orientation:landscape)_and_(max-height:540px)]:w-[min(40vw,calc((100svh-68px)/1.226))]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(244,216,138,0.24)_0%,rgba(122,22,42,0.18)_48%,transparent_76%)]"
              />
              {hasShivaVideo ? (
                <div
                  className="relative aspect-[2160/2648] w-full"
                  style={{
                    maskImage: "url('/assets/art/shiv-parvati-video-mask.png')",
                    WebkitMaskImage: "url('/assets/art/shiv-parvati-video-mask.png')",
                    maskSize: '100% 100%',
                    WebkitMaskSize: '100% 100%',
                    maskRepeat: 'no-repeat',
                    WebkitMaskRepeat: 'no-repeat',
                    maskMode: 'alpha',
                  }}
                >
                  {!shivaFrameReady && (
                    <img
                      src="/assets/art/shiv-parvati-blessing-poster.jpg"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                    />
                  )}
                  {videosAttached && (
                    <video
                      ref={(el) => {
                        shivaVideoRef.current = el;
                        if (el) shivaVideoElRef.current = el;
                      }}
                      src="/videos/shiv-parvati-blessing.mp4"
                      muted
                      playsInline
                      preload="auto"
                      onLoadedData={() => {
                        setShivaFrameReady(true);
                        if (shivaInRangeRef.current) playShivaOnce();
                      }}
                      onCanPlay={() => {
                        setShivaFrameReady(true);
                        if (shivaInRangeRef.current) playShivaOnce();
                      }}
                      onCanPlayThrough={() => {
                        setShivaFrameReady(true);
                        if (shivaInRangeRef.current) playShivaOnce();
                      }}
                      onPlaying={() => {
                        shivaStartingRef.current = false;
                        shivaHasPlayedRef.current = true;
                        setShivaFrameReady(true);
                        setShivaVideoState('playing');
                      }}
                      onEnded={() => {
                        shivaStartingRef.current = false;
                        shivaVideoEndedRef.current = true;
                        setShivaVideoState('ended');
                        setBlessedShiva(true);
                        spawnPetals(46, 'gold');
                      }}
                      onError={(e) => {
                        if (e.currentTarget.error) {
                          console.warn('[SacredJourney3D:shiva] media error', e.currentTarget.error.code, e.currentTarget.error.message);
                          handleShivaRetry();
                        }
                      }}
                      className={`relative z-10 h-full w-full object-cover object-center transition-opacity duration-300 ${
                        shivaFrameReady ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  )}
                </div>
              ) : (
                <img
                  src="/assets/art/shiv-parvati-cutout.png"
                  alt="Lord Shiva and Goddess Parvati seated serenely on Mount Kailash"
                  className="mx-auto h-auto w-full object-contain drop-shadow-[0_0_50px_rgba(244,216,138,0.24)]"
                />
              )}

              {/* Flickering Living Diya Warmth anchored precisely to the painted flame */}
              <motion.div
                aria-hidden="true"
                animate={{ scale: [0.92, 1.16, 0.96, 1.1, 0.92], opacity: [0.35, 0.72, 0.45, 0.68, 0.35] }}
                transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
                className={`pointer-events-none absolute ${
                  hasShivaVideo ? 'left-[29.2%] top-[83%]' : 'left-[34%] top-[76%]'
                } h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,220,120,0.75)_0%,rgba(242,148,52,0.28)_42%,transparent_72%)]`}
              />

              {/* Subtle static flare ONLY on image fallback */}
              {!hasShivaVideo && (
                <motion.div
                  aria-hidden="true"
                  style={{ opacity: shivaFlareOpacity, scale: shivaFlareScale }}
                  className="pointer-events-none absolute left-[50%] top-[56%] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,248,220,0.92)_0%,rgba(244,216,138,0.45)_30%,rgba(200,155,60,0.24)_56%,transparent_76%)] blur-md"
                />
              )}

              {(shivaVideoState === 'ended' || (!hasShivaVideo && blessedShiva)) && (
                <>
                  <span
                    className={`animate-blessing-ripple pointer-events-none absolute ${
                      hasShivaVideo ? 'left-[42%] top-[47%]' : 'left-[50%] top-[56%]'
                    } h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#f4d88a]/75`}
                  />
                  <span
                    className={`animate-blessing-ripple pointer-events-none absolute ${
                      hasShivaVideo ? 'left-[42%] top-[47%]' : 'left-[50%] top-[56%]'
                    } h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#e8c97a]/55`}
                    style={{ animationDelay: '0.45s' }}
                  />
                </>
              )}
            </motion.div>

            <motion.div
              style={{
                opacity: shivaTextOpacity,
                y: shivaTextY,
                pointerEvents: shivaTextPointerEvents,
              }}
              className="max-w-md text-center lg:text-left [@media(orientation:landscape)_and_(max-height:540px)]:max-w-sm [@media(orientation:landscape)_and_(max-height:540px)]:text-left"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8c97a]/55 bg-[#2e060e]/92 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f4d88a]">
                <Sparkles className="h-3 w-3" />
                {labels.shivaBadge}
              </span>
              <h2
                className={`gold-foil-text-light mt-2 ${
                  lang === 'en'
                    ? 'font-display text-2xl sm:text-5xl tracking-[0.04em] py-1'
                    : 'font-display text-3xl sm:text-5xl font-bold'
                }`}
              >
                {labels.shivaTitle}
              </h2>
              <p className="font-serif-royal mt-1.5 text-base italic leading-snug text-[#faf2e2]/92 sm:mt-3 sm:text-xl sm:leading-relaxed">
                {labels.shivaSub}
              </p>

              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f4d88a] sm:mt-3 sm:text-[11px]">
                {shivaVideoState === 'ended'
                  ? labels.shivaBlessed
                  : shivaVideoState === 'playing'
                    ? labels.shivaPlaying
                    : shivaVideoState === 'tap-needed'
                      ? labels.shivaTap
                      : shivaPhase === 'blessed'
                        ? labels.shivaBlessed
                        : labels.shivaScroll}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:mt-5 lg:justify-start [@media(orientation:landscape)_and_(max-height:540px)]:justify-start">
                <button
                  type="button"
                  onClick={replayShiva}
                  className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#e8c97a]/70 bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#faf2e2] shadow-[0_10px_30px_rgba(200,155,60,0.3)] transition hover:scale-105 hover:brightness-110"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#f4d88a]" />
                  {blessedShiva && shivaVideoState !== 'tap-needed'
                    ? labels.shivaBtnAgain
                    : labels.shivaBtn}
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* ==================== SCENE 3: REAL PAINTED LORD GANESHA ==================== */}
        <motion.div
          style={{
            opacity: ganeshOpacity,
            visibility: ganeshVisibility,
            scale: ganeshScale,
            rotateY: ganeshRotY,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: stageInView ? 'transform, opacity' : 'auto',
          }}
          className="pointer-events-none absolute inset-0 z-[6] flex items-center justify-center px-4 pb-24 pt-7 md:px-6 md:py-0 [@media(orientation:landscape)_and_(max-height:540px)]:pb-12 [@media(orientation:landscape)_and_(max-height:540px)]:pt-6"
        >
          {/* Warm Rotating Marigold-Gold-Crimson Sunbeam Halo behind Ganesh Ji (radial-masked, zero blur-2xl pass!) */}
          <motion.div
            aria-hidden="true"
            style={{
              rotate: ganeshHaloRot,
              willChange: stageInView ? 'transform' : 'auto',
              transform: 'translateZ(0)',
              maskImage: 'radial-gradient(circle, #000 0%, rgba(0,0,0,0.68) 38%, rgba(0,0,0,0.2) 58%, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(circle, #000 0%, rgba(0,0,0,0.68) 38%, rgba(0,0,0,0.2) 58%, transparent 72%)',
            }}
            className="absolute h-[400px] w-[400px] rounded-full bg-[conic-gradient(from_0deg,rgba(242,184,72,0.3),transparent_24deg,rgba(154,27,50,0.26)_52deg,transparent_80deg,rgba(242,184,72,0.26)_130deg,transparent_165deg,rgba(224,96,52,0.22)_220deg,transparent_255deg,rgba(242,184,72,0.3)_310deg)] sm:h-[640px] sm:w-[640px] lg:h-[780px] lg:w-[780px]"
          />

          <div className="relative flex max-w-6xl flex-col items-center justify-center gap-2 sm:gap-5 lg:flex-row-reverse lg:gap-12 [@media(orientation:landscape)_and_(max-height:540px)]:flex-row-reverse [@media(orientation:landscape)_and_(max-height:540px)]:gap-6">
            <motion.div
              style={
                hasGaneshVideo
                  ? { willChange: stageInView ? 'transform' : 'auto', transform: 'translateZ(0)' }
                  : { rotateZ: ganeshGreetRock, transformOrigin: '50% 72%' }
              }
              animate={stageInView ? { y: [0, -5, 0] } : undefined}
              transition={{ repeat: Infinity, duration: 5.8, ease: 'easeInOut' }}
              className="relative w-[min(64vw,calc((100svh-315px)/1.778),300px)] sm:w-[min(52vw,calc((100svh-305px)/1.778),340px)] lg:w-[min(34vw,calc((100svh-80px)/1.778),430px)] [@media(orientation:landscape)_and_(max-height:540px)]:w-[min(28vw,calc((100svh-72px)/1.778))]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(248,194,76,0.24)_0%,rgba(154,27,50,0.18)_50%,transparent_76%)]"
              />

              {/* Floating "Hi!" Greeting Pill */}
              <motion.div
                style={{ opacity: ganeshTextOpacity, y: ganeshTextY }}
                className="absolute -top-3 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#e8c97a]/75 bg-[#2e060e]/95 px-3 py-1 text-[9.5px] font-semibold tracking-[0.08em] text-[#f4d88a] shadow-[0_12px_32px_rgba(200,155,60,0.42)] sm:-top-4 sm:px-4 sm:py-1.5 sm:text-[10.5px]"
              >
                {labels.ganeshHi}
              </motion.div>

              {hasGaneshVideo ? (
                <div
                  className="relative aspect-[1080/1920] w-full"
                  style={{
                    maskImage: "url('/assets/art/ganesh-video-mask.png')",
                    WebkitMaskImage: "url('/assets/art/ganesh-video-mask.png')",
                    maskSize: '100% 100%',
                    WebkitMaskSize: '100% 100%',
                    maskRepeat: 'no-repeat',
                    WebkitMaskRepeat: 'no-repeat',
                    maskMode: 'alpha',
                  }}
                >
                  {!ganeshFrameReady && (
                    <img
                      src="/assets/art/ganesh-greeting-poster.jpg"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                    />
                  )}
                  {videosAttached && (
                    <video
                      ref={(el) => {
                        ganeshVideoRef.current = el;
                        if (el) ganeshVideoElRef.current = el;
                      }}
                      src="/videos/ganesh-greeting.mp4"
                      muted
                      playsInline
                      preload="auto"
                      onLoadedData={() => {
                        setGaneshFrameReady(true);
                        if (ganeshInRangeRef.current) playGaneshOnce();
                      }}
                      onCanPlay={() => {
                        setGaneshFrameReady(true);
                        if (ganeshInRangeRef.current) playGaneshOnce();
                      }}
                      onCanPlayThrough={() => {
                        setGaneshFrameReady(true);
                        if (ganeshInRangeRef.current) playGaneshOnce();
                      }}
                      onPlaying={() => {
                        ganeshStartingRef.current = false;
                        ganeshHasPlayedRef.current = true;
                        setGaneshFrameReady(true);
                        setGaneshVideoState('playing');
                      }}
                      onEnded={() => {
                        ganeshStartingRef.current = false;
                        ganeshVideoEndedRef.current = true;
                        setGaneshVideoState('ended');
                        spawnPetals(46, 'marigold');
                      }}
                      onError={(e) => {
                        if (e.currentTarget.error) {
                          console.warn('[SacredJourney3D:ganesh] media error', e.currentTarget.error.code, e.currentTarget.error.message);
                          handleGaneshRetry();
                        }
                      }}
                      className={`relative z-10 h-full w-full object-cover object-center transition-opacity duration-300 ${
                        ganeshFrameReady ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  )}
                </div>
              ) : (
                <img
                  src="/assets/art/ganesh-cutout.png"
                  alt="Lord Ganesha raising his hand in Abhaya Mudra blessing"
                  className="mx-auto h-auto w-full object-contain drop-shadow-[0_0_54px_rgba(242,174,64,0.3)]"
                />
              )}

              {/* Static palm flare/rings ONLY when falling back without video */}
              {!hasGaneshVideo && (
                <>
                  <motion.div
                    aria-hidden="true"
                    style={{
                      opacity: ganeshPalmFlareOpacity,
                      scale: ganeshPalmFlareScale,
                    }}
                    className="pointer-events-none absolute left-[33.5%] top-[47.5%] h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,248,214,0.92)_0%,rgba(248,194,76,0.48)_34%,rgba(224,96,52,0.18)_60%,transparent_76%)] blur-md"
                  />
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [0.4, 2.2], opacity: [0.85, 0] }}
                    transition={{ repeat: Infinity, duration: 2.2, ease: 'easeOut' }}
                    className="pointer-events-none absolute left-[33.5%] top-[47.5%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ffe299]/85"
                  />
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [0.4, 2.5], opacity: [0.75, 0] }}
                    transition={{ repeat: Infinity, duration: 2.2, delay: 0.7, ease: 'easeOut' }}
                    className="pointer-events-none absolute left-[33.5%] top-[47.5%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f2a644]/75"
                  />
                </>
              )}

              {/* Expanding golden blessing rings radiating subtly when the video completes */}
              {hasGaneshVideo && ganeshVideoState === 'ended' && (
                <>
                  <span className="animate-blessing-ripple pointer-events-none absolute left-[28%] top-[46%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#f4d88a]/75" />
                  <span
                    className="animate-blessing-ripple pointer-events-none absolute left-[28%] top-[46%] h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#c89b3c]/55"
                    style={{ animationDelay: '0.45s' }}
                  />
                </>
              )}

              {/* Extra Warm Diya Radiance glow across the bottom lamps when lit (zero blend-mode readback!) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-[3%] h-24 transition-opacity duration-1000"
                style={{
                  opacity: diyaLit ? 0.92 : 0.35,
                  background:
                    'radial-gradient(ellipse 68% 72% at 50% 60%, rgba(255,214,110,0.36), rgba(255,168,48,0.12) 48%, transparent 76%)',
                }}
              />
            </motion.div>

            <motion.div
              style={{
                opacity: ganeshTextOpacity,
                y: ganeshTextY,
                pointerEvents: ganeshTextPointerEvents,
              }}
              className="max-w-md text-center lg:text-left [@media(orientation:landscape)_and_(max-height:540px)]:max-w-sm [@media(orientation:landscape)_and_(max-height:540px)]:text-left"
            >
              <p className="font-sanskrit text-xs sm:text-sm text-[#f4d88a]">
                {labels.ganeshMantra}
              </p>
              <h2
                className={`gold-foil-text-light mt-1.5 sm:mt-2 ${
                  lang === 'en'
                    ? 'font-display text-2xl sm:text-5xl tracking-[0.04em] py-1'
                    : 'font-display text-3xl sm:text-5xl font-bold'
                }`}
              >
                {labels.ganeshTitle}
              </h2>
              <p className="font-serif-royal mt-1.5 text-base italic leading-snug text-[#faf2e2]/90 sm:mt-3 sm:text-xl sm:leading-relaxed">
                {labels.ganeshSub}
              </p>

              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f4d88a] sm:mt-3 sm:text-[11px]">
                {ganeshVideoState === 'ended'
                  ? labels.ganeshEnded
                  : ganeshVideoState === 'playing'
                    ? labels.ganeshPlaying
                    : ganeshVideoState === 'tap-needed'
                      ? labels.ganeshTap
                      : ganeshPhase === 'greeting'
                        ? labels.ganeshEnded
                        : labels.ganeshScroll}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:mt-5 sm:gap-2.5 lg:justify-start [@media(orientation:landscape)_and_(max-height:540px)]:justify-start">
                <button
                  type="button"
                  onClick={() => {
                    playGaneshOnce();
                    triggerBell();
                  }}
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-[#e8c97a]/55 bg-[#2a060d]/88 px-3 py-1.5 sm:px-4 sm:py-2 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#f4d88a] transition hover:scale-105 hover:bg-[#4a0d18]"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {labels.ringBell}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playGaneshOnce();
                    spawnPetals(42, 'marigold');
                  }}
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-[#e8c97a]/55 bg-[#2a060d]/88 px-3 py-1.5 sm:px-4 sm:py-2 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#ffe4b5] transition hover:scale-105 hover:bg-[#4a0d18]"
                >
                  <Flower2 className="h-3.5 w-3.5" />
                  {labels.offerPushpa}
                </button>
                <button
                  type="button"
                  onClick={replayGanesh}
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-[#f4d88a]/65 bg-[#3d0a12]/90 px-3 py-1.5 sm:px-4 sm:py-2 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#fff0c2] transition hover:scale-105 hover:bg-[#5c1020]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#f4d88a]" />
                  {labels.ganeshAgain}
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* ==================== SCENE 4: ENTER ROYAL INVITATION PORTAL ==================== */}
        <motion.div
          style={{ opacity: portalOpacity, visibility: portalVisibility }}
          className="pointer-events-none absolute inset-0 z-[7] flex flex-col items-center justify-center overflow-hidden px-6 text-center"
        >
          {/* Quiet Kanjeevaram Velvet Gradient with One Soft Threshold Glow Below */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 40% at 50% 82%, rgba(212,166,68,0.16) 0%, rgba(122,22,42,0.22) 42%, transparent 74%), radial-gradient(ellipse 90% 55% at 50% 10%, rgba(68,11,24,0.35) 0%, transparent 65%), linear-gradient(180deg, #160308 0%, #24050d 45%, #300712 78%, #180308 100%)',
            }}
          />

          {/* Subtle Diagonal Silk Light Veil (pure atmosphere, zero pattern clutter) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(125deg, transparent 28%, rgba(244,216,138,0.032) 48%, rgba(244,216,138,0.01) 54%, transparent 70%)',
            }}
          />

          {/* Bespoke Minimal Mobile-First Cusped Jharokha Arch (portrait on mobile, wider palace arch on sm+) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 600"
            fill="none"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[min(86svh,640px)] w-[min(90vw,410px)] -translate-x-1/2 -translate-y-1/2 sm:hidden"
          >
            <defs>
              <linearGradient id="portalArchGoldMobile" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F4D88A" stopOpacity="0.62" />
                <stop offset="45%" stopColor="#C89B3C" stopOpacity="0.28" />
                <stop offset="88%" stopColor="#C89B3C" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#C89B3C" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Minimal Lotus Bud Finial at Peak */}
            <path
              d="M180 28 C176 36, 174 42, 180 48 C186 42, 184 36, 180 28 Z"
              stroke="#F4D88A"
              strokeOpacity="0.6"
              strokeWidth="0.9"
            />
            <path
              d="M170 46 C173 41, 177 42, 180 48 C183 42, 187 41, 190 46"
              stroke="#E8C97A"
              strokeOpacity="0.4"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
            <circle cx="180" cy="18" r="1.8" fill="#F4D88A" fillOpacity="0.7" />

            {/* Single Whisper-Thin Pointed Palace Arch */}
            <path
              d="M28 548 V228 C28 136, 98 86, 152 68 C166 63, 174 56, 180 48 C186 56, 194 63, 208 68 C262 86, 332 136, 332 228 V548"
              stroke="url(#portalArchGoldMobile)"
              strokeWidth="1.05"
            />

            {/* Subtle Base Horizon Curve */}
            <path
              d="M84 522 Q180 546 276 522"
              stroke="#E8C97A"
              strokeOpacity="0.24"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
            <circle cx="180" cy="534" r="2" fill="#F4D88A" fillOpacity="0.45" />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 760 560"
            fill="none"
            className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[min(86svh,600px)] w-[min(90vw,820px)] -translate-x-1/2 -translate-y-1/2 sm:block"
          >
            <defs>
              <linearGradient id="portalArchGoldDesktop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F4D88A" stopOpacity="0.62" />
                <stop offset="45%" stopColor="#C89B3C" stopOpacity="0.26" />
                <stop offset="88%" stopColor="#C89B3C" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#C89B3C" stopOpacity="0" />
              </linearGradient>
            </defs>

            <path
              d="M380 24 C376 32, 374 38, 380 44 C386 38, 384 32, 380 24 Z"
              stroke="#F4D88A"
              strokeOpacity="0.6"
              strokeWidth="0.95"
            />
            <path
              d="M369 42 C372 37, 377 38, 380 44 C383 38, 388 37, 391 42"
              stroke="#E8C97A"
              strokeOpacity="0.4"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
            <circle cx="380" cy="14" r="1.9" fill="#F4D88A" fillOpacity="0.7" />

            <path
              d="M44 520 V260 C44 134, 198 76, 336 60 C358 57, 372 51, 380 44 C388 51, 402 57, 424 60 C562 76, 716 134, 716 260 V520"
              stroke="url(#portalArchGoldDesktop)"
              strokeWidth="1.05"
            />

            <path
              d="M210 492 Q380 518 550 492"
              stroke="#E8C97A"
              strokeOpacity="0.24"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
            <circle cx="380" cy="505" r="2" fill="#F4D88A" fillOpacity="0.45" />
          </svg>

          {/* Editorial Mobile-First Foreground Typography (uncluttered and luminous) */}
          <motion.div
            style={{ scale: portalScale }}
            className="relative z-10 flex w-full max-w-2xl flex-col items-center justify-center px-4"
          >
            {/* Whisper Eyebrow with Delicate Hairlines */}
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-6 sm:w-10 bg-gradient-to-r from-transparent to-[#e8c97a]/55" />
              <span className="text-[9.5px] sm:text-[10.5px] font-medium uppercase tracking-[0.26em] text-[#e8c97a]/90">
                {labels.portalTag}
              </span>
              <span className="h-px w-6 sm:w-10 bg-gradient-to-l from-transparent to-[#e8c97a]/55" />
            </div>

            {/* Mobile-First Stacked Couple Lockup (inline on sm+) */}
            <h2 className="mt-6 sm:mt-7 flex flex-col items-center justify-center sm:flex-row sm:gap-3">
              <span
                className={`gold-foil-text-light block ${
                  lang === 'en'
                    ? 'font-display text-[2.35rem] min-[380px]:text-[2.65rem] leading-[1.08] tracking-[0.06em] sm:text-4xl md:text-5xl lg:text-6xl'
                    : 'font-display text-4xl font-bold leading-snug sm:text-4xl md:text-5xl lg:text-6xl'
                }`}
              >
                {t.gate.brideShort}
              </span>
              <span className="font-script my-0.5 text-3xl font-normal text-[#f4d88a]/85 sm:my-0 sm:text-3xl md:text-4xl lg:text-5xl">
                {t.gate.joiner}
              </span>
              <span
                className={`gold-foil-text-light block ${
                  lang === 'en'
                    ? 'font-display text-[2.35rem] min-[380px]:text-[2.65rem] leading-[1.08] tracking-[0.06em] sm:text-4xl md:text-5xl lg:text-6xl'
                    : 'font-display text-4xl font-bold leading-snug sm:text-4xl md:text-5xl lg:text-6xl'
                }`}
              >
                {t.gate.groomShort}
              </span>
            </h2>

            <p className="font-serif-royal mt-4 text-lg sm:text-2xl italic tracking-[0.02em] text-[#faf2e2]/92">
              {labels.portalTitle}
            </p>

            {/* Minimal Single Diamond Hairline */}
            <div aria-hidden="true" className="mt-6 flex items-center justify-center gap-2.5">
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#e8c97a]/55" />
              <span className="h-1.5 w-1.5 rotate-45 bg-[#f4d88a]/80" />
              <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#e8c97a]/55" />
            </div>

            {/* Clean Luminous Enter Button */}
            <button
              type="button"
              onClick={() => scrollToSection('hero', 20)}
              style={{ pointerEvents: portalPointerEvents }}
              className="cursor-pointer mt-7 inline-flex items-center gap-2 rounded-full border border-[#e8c97a]/75 bg-[#3b0813]/92 px-8 py-3.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[#faf2e2] shadow-[0_12px_34px_rgba(200,155,60,0.22)] transition hover:-translate-y-0.5 hover:border-[#f4d88a] hover:bg-[#520d1c]"
            >
              <span>{labels.portalBtn}</span>
              <ChevronDown className="h-4 w-4 text-[#f4d88a]" />
            </button>
          </motion.div>
        </motion.div>

        {/* Bottom seamless blend edge toward the Royal Ivory Palace below */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[8] h-16 bg-gradient-to-t from-[#32060f] to-transparent"
        />

        {/* Right-edge Desktop Scene Compass */}
        <nav
          aria-label="3D Journey progress"
          className="absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex"
        >
          {[
            { id: 'kailash', label: labels.nav[0], frac: 0.04 },
            { id: 'shiva', label: labels.nav[1], frac: 0.42 },
            { id: 'ganesh', label: labels.nav[2], frac: 0.74 },
            { id: 'itinerary', label: labels.nav[3], frac: 0.97 },
          ].map((step) => {
            const active = activeScene === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => jumpToProgress(step.frac)}
                className="cursor-pointer group flex items-center gap-2.5 text-right outline-none"
              >
                <span
                  className={`text-[9.5px] font-semibold uppercase tracking-[0.2em] transition ${
                    active ? 'text-[#f4d88a] opacity-100' : 'text-[#faf2e2]/60 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {step.label}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    active
                      ? 'h-3 w-3 bg-[#f4d88a] shadow-[0_0_16px_rgba(244,216,138,0.9)]'
                      : 'h-2 w-2 bg-[#faf2e2]/40 group-hover:bg-[#e8c97a]'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Mobile Aesthetic Scroll-Down Cue (tappable too, hides on Portal where Enter button shines) */}
        {activeScene !== 'itinerary' && (() => {
          const idx = activeScene === 'kailash' ? 0 : activeScene === 'shiva' ? 1 : 2;
          const targetFrac = [0.42, 0.74, 0.97][idx];
          return (
            <button
              type="button"
              onClick={() => jumpToProgress(targetFrac)}
              className="cursor-pointer absolute bottom-[max(3.55rem,calc(env(safe-area-inset-bottom)+3.15rem))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#e8c97a]/40 bg-[#24040a]/85 px-3.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#f4d88a] shadow-[0_4px_16px_rgba(0,0,0,0.4)] md:hidden"
            >
              <span className="text-[#faf2e2]/70">{idx + 1}/4</span>
              <span aria-hidden="true" className="h-2.5 w-px bg-[#e8c97a]/45" />
              <span>{labels.mobileCues[idx]}</span>
              <ChevronDown className="h-3.5 w-3.5 animate-bounce text-[#f4d88a]" />
            </button>
          );
        })()}

        {/* Mobile Bottom-Center Compact Scene Stepper */}
        <nav
          aria-label="Mobile 3D journey stepper"
          className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#c89b3c]/50 bg-[#26040b]/92 px-2 py-1 md:hidden"
        >
          {[
            { id: 'kailash', label: labels.nav[0], frac: 0.04 },
            { id: 'shiva', label: labels.nav[1], frac: 0.42 },
            { id: 'ganesh', label: labels.nav[2], frac: 0.74 },
            { id: 'itinerary', label: labels.nav[3], frac: 0.97 },
          ].map((step) => {
            const active = activeScene === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => jumpToProgress(step.frac)}
                aria-label={step.label}
                className="cursor-pointer flex min-h-[30px] min-w-[26px] items-center justify-center px-1 outline-none"
              >
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    active
                      ? 'h-2 w-5 bg-[#f4d88a] shadow-[0_0_10px_rgba(244,216,138,0.9)]'
                      : 'h-2 w-2 bg-[#faf2e2]/40'
                  }`}
                />
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
