import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, Eye, EyeOff, KeyRound, Lock, Music2, Shield } from 'lucide-react';
import ganeshaIdolImg from '../../assets/icons/ganesha-idol.jpg';
import shreenathjiIdolImg from '../../assets/icons/shreenathji-idol.jpg';
import mandalaGoldClean from '../../assets/images/mandala-gold-clean.png';
import { isAdminCode, verifyAdminPassword } from '../data/adminConfig';
import { lookupGuest, normalizeCode } from '../data/guests';
import { useLanguage } from '../context/LanguageContext';
import { playTempleBell } from '../utils/templeChimes';
import LanguageSwitcher from './LanguageSwitcher';
import CraftedByCredit from './CraftedByCredit';
import { CornerOrnament, FloralToran, GoldDivider, MandalaSvg } from './MandalaDecor';

export default function GuestGate({
  initialCode = '',
  initialError = '',
  isOpen = false,
  onPrepareAudio,
  onPrepareUnlock,
  onUnlock,
}) {
  const { lang, t } = useLanguage();
  const [code, setCode] = useState(() => normalizeCode(initialCode));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(initialError);
  const [shakeKey, setShakeKey] = useState(0);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [opening, setOpening] = useState(false);
  const [matchedGuest, setMatchedGuest] = useState(() =>
    initialCode ? lookupGuest(initialCode) : null,
  );

  const canvasRef = useRef(null);
  const cardRef = useRef(null);
  const sparksRef = useRef([]);
  const burstTriggeredRef = useRef(false);
  const openTimerRef = useRef(0);

  const inputRef = useRef(null);
  const unlockingRef = useRef(false);
  const inputFocusedRef = useRef(false);
  const lastBlurTimeRef = useRef(0);
  const restViewportRef = useRef({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height:
      typeof window !== 'undefined'
        ? Math.max(window.innerHeight || 0, window.visualViewport?.height || 0)
        : 0,
  });
  const unlockCleanupRef = useRef(null);

  const requiresPassword = isAdminCode(code);
  const liveMatch = requiresPassword ? null : lookupGuest(code);

  const enterSilentText =
    lang === 'gu' ? 'સંગીત વિના પ્રવેશ કરો' : lang === 'hi' ? 'संगीत बिना प्रवेश करें' : 'Enter Silently';
  const verifiedText =
    lang === 'gu' ? 'નિમંત્રણ ચકાસાયું' : lang === 'hi' ? 'निमंत्रण सत्यापित' : 'Verified Invitation';

  useEffect(() => {
    window.scrollTo(0, 0);

    const updateRestingHeight = () => {
      if (typeof window === 'undefined' || unlockingRef.current) return;
      const vw = window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      if (Math.abs(vw - restViewportRef.current.width) > 40) {
        restViewportRef.current = { width: vw, height: vh };
        return;
      }
      if (!inputFocusedRef.current) {
        restViewportRef.current.height = Math.max(restViewportRef.current.height, vh);
      }
    };

    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    window.addEventListener('resize', updateRestingHeight, { passive: true });
    vv?.addEventListener('resize', updateRestingHeight, { passive: true });

    return () => {
      window.removeEventListener('resize', updateRestingHeight);
      vv?.removeEventListener('resize', updateRestingHeight);
      if (unlockCleanupRef.current) unlockCleanupRef.current();
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      unlockingRef.current = false;
      burstTriggeredRef.current = false;
      setIsUnlocking(false);
      setOpening(false);
    }
  }, [isOpen]);

  // 60fps silk ribbons, floating golden sky diyas, petals & shimmering embers
  useEffect(() => {
    if (isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#f4d88a', '#e8c97a', '#f59e0b', '#fff3c4', '#c89b3c'];
    const isMobile = window.innerWidth < 768;
    const emberCount = isMobile ? 38 : 66;
    const diyaCount = isMobile ? 6 : 10;

    const emberSprites = new Map();
    for (const col of palette) {
      const sc = document.createElement('canvas');
      sc.width = 48;
      sc.height = 48;
      const sctx = sc.getContext('2d');
      if (sctx) {
        const g = sctx.createRadialGradient(24, 24, 0, 24, 24, 24);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(38, 4, 11, 0)');
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, 48, 48);
      }
      emberSprites.set(col, sc);
    }

    const diyaSprite = document.createElement('canvas');
    diyaSprite.width = 96;
    diyaSprite.height = 96;
    const dctx = diyaSprite.getContext('2d');
    if (dctx) {
      const outer = dctx.createRadialGradient(48, 48, 0, 48, 48, 46);
      outer.addColorStop(0, 'rgba(255, 224, 150, 0.56)');
      outer.addColorStop(0.32, 'rgba(232, 162, 76, 0.24)');
      outer.addColorStop(1, 'rgba(38, 4, 11, 0)');
      dctx.fillStyle = outer;
      dctx.fillRect(0, 0, 96, 96);

      const body = dctx.createRadialGradient(48, 46, 0, 48, 48, 11);
      body.addColorStop(0, '#fff9e6');
      body.addColorStop(0.55, '#f6c46a');
      body.addColorStop(1, '#c8772e');
      dctx.fillStyle = body;
      dctx.beginPath();
      dctx.ellipse(48, 48, 6.5, 8.8, 0, 0, Math.PI * 2);
      dctx.fill();

      dctx.fillStyle = 'rgba(122, 22, 42, 0.78)';
      dctx.fillRect(44, 55, 8, 2.2);
    }

    let ribbonGrads = [];
    const buildRibbonGrads = (w, h) => {
      const g1 = ctx.createLinearGradient(0, h * 0.34, w, h * 0.34);
      g1.addColorStop(0, 'rgba(200, 155, 60, 0)');
      g1.addColorStop(0.5, 'rgba(244, 216, 138, 0.14)');
      g1.addColorStop(1, 'rgba(200, 155, 60, 0)');

      const g2 = ctx.createLinearGradient(0, h * 0.64, w, h * 0.64);
      g2.addColorStop(0, 'rgba(122, 22, 42, 0)');
      g2.addColorStop(0.5, 'rgba(232, 180, 90, 0.13)');
      g2.addColorStop(1, 'rgba(122, 22, 42, 0)');

      const g3 = ctx.createLinearGradient(0, h * 0.48, w, h * 0.48);
      g3.addColorStop(0, 'rgba(245, 158, 11, 0)');
      g3.addColorStop(0.5, 'rgba(244, 216, 138, 0.12)');
      g3.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ribbonGrads = [g1, g2, g3];
    };

    const makeParticles = (w, h) => {
      const list = [];
      for (let i = 0; i < emberCount; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.36,
          vy: -0.22 - Math.random() * 0.48,
          r: i % 5 === 0 ? 4 + Math.random() * 4.2 : 1.1 + Math.random() * 2.3,
          alpha: 0.32 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          color: palette[i % palette.length],
          kind: i % 5 === 0 ? 'petal' : 'ember',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.036,
        });
      }
      for (let j = 0; j < diyaCount; j++) {
        const leftSide = j % 2 === 0;
        const laneX = leftSide
          ? w * (0.06 + Math.random() * 0.22)
          : w * (0.72 + Math.random() * 0.22);
        list.push({
          x: laneX,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.14,
          vy: -0.3 - Math.random() * 0.28,
          r: 7 + Math.random() * 7,
          alpha: 0.72 + Math.random() * 0.26,
          phase: Math.random() * Math.PI * 2,
          color: '#ffd98e',
          kind: 'diya',
          rot: 0,
          vrot: 0,
        });
      }
      return list;
    };

    const init = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      buildRibbonGrads(canvas.width, canvas.height);
      sparksRef.current = makeParticles(canvas.width, canvas.height);
    };
    init();
    window.addEventListener('resize', init, { passive: true });
    window.addEventListener('orientationchange', init, { passive: true });

    const drawSilkRibbon = (t, yRatio, amp, freq, thickness, grad, alpha, speed) => {
      const w = canvas.width;
      const h = canvas.height;
      const steps = isMobile ? 22 : 36;

      ctx.save();
      ctx.globalAlpha = burstTriggeredRef.current ? alpha * 0.35 : alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const wave =
          Math.sin(u * Math.PI * freq + t * speed) * amp +
          Math.cos(u * Math.PI * (freq * 0.6) - t * speed * 0.7) * (amp * 0.45);
        const y = h * yRatio + wave - thickness * (0.35 + 0.65 * Math.sin(u * Math.PI));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const x = u * w;
        const wave =
          Math.sin(u * Math.PI * freq + t * speed + 0.38) * amp * 1.08 +
          Math.cos(u * Math.PI * (freq * 0.6) - t * speed * 0.68) * (amp * 0.42);
        const y = h * yRatio + wave + thickness * (0.35 + 0.65 * Math.sin(u * Math.PI));
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(244, 216, 138, 0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const wave =
          Math.sin(u * Math.PI * freq + t * speed) * amp +
          Math.cos(u * Math.PI * (freq * 0.6) - t * speed * 0.7) * (amp * 0.45);
        const y = h * yRatio + wave - thickness * (0.35 + 0.65 * Math.sin(u * Math.PI));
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
      if (document.hidden) return;
      time += 0.014;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (ribbonGrads.length === 3) {
        drawSilkRibbon(time, 0.34, canvas.height * 0.065, 2.1, isMobile ? 28 : 42, ribbonGrads[0], 0.9, 0.85);
        drawSilkRibbon(time + 2.4, 0.64, canvas.height * 0.055, 1.7, isMobile ? 24 : 38, ribbonGrads[1], 0.85, -0.68);
        drawSilkRibbon(time + 4.9, 0.48, canvas.height * 0.048, 2.4, isMobile ? 16 : 24, ribbonGrads[2], 0.75, 1.05);
      }

      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const s = sparksRef.current[i];
        s.phase += 0.028;
        s.x += s.vx + Math.sin(s.phase) * (s.kind === 'diya' ? 0.28 : 0.35);
        s.y += s.vy;
        s.rot += s.vrot;

        if (burstTriggeredRef.current) {
          s.vx *= 0.985;
          s.vy += s.kind === 'diya' ? -0.05 : 0.045;
          s.alpha -= 0.008;
        } else {
          if (s.y < -36) {
            s.y = canvas.height + 28;
            if (s.kind === 'diya') {
              const leftSide = Math.random() > 0.5;
              s.x = leftSide
                ? canvas.width * (0.06 + Math.random() * 0.22)
                : canvas.width * (0.72 + Math.random() * 0.22);
            } else {
              s.x = Math.random() * canvas.width;
            }
          }
          if (s.x < -28) s.x = canvas.width + 24;
          if (s.x > canvas.width + 28) s.x = -24;
        }

        if (s.alpha <= 0) {
          sparksRef.current.splice(i, 1);
          continue;
        }

        const twinkle = 0.76 + 0.24 * Math.sin(s.phase * 1.9);
        ctx.globalAlpha = s.alpha * twinkle;
        if (s.kind === 'diya') {
          const sz = s.r * 7.6;
          ctx.setTransform(1, 0, 0, 1, s.x, s.y);
          ctx.drawImage(diyaSprite, -sz / 2, -sz / 2, sz, sz);
        } else if (s.kind === 'petal') {
          const c = Math.cos(s.rot);
          const sn = Math.sin(s.rot);
          ctx.setTransform(c, sn, -sn, c, s.x, s.y);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, s.r * 0.58, s.r, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const sprite = emberSprites.get(s.color);
          const sz = s.r * 6.4;
          ctx.setTransform(1, 0, 0, 1, s.x, s.y);
          if (sprite) ctx.drawImage(sprite, -sz / 2, -sz / 2, sz, sz);
        }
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
  }, [isOpen]);

  const spawnUnlockBurst = () => {
    burstTriggeredRef.current = true;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const colors = ['#fff3c4', '#f4d88a', '#f59e0b', '#e8c97a', '#c89b3c'];
    for (let i = 0; i < 65; i++) {
      const a = (Math.PI * 2 * i) / 65 + Math.random() * 0.2;
      const sp = 2.4 + Math.random() * 5.8;
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.2,
        r: 2 + Math.random() * 4.5,
        alpha: 1,
        phase: Math.random() * Math.PI * 2,
        color: colors[i % colors.length],
        kind: i % 3 === 0 ? 'petal' : 'ember',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
      });
    }
  };

  const applyCardTilt = (clientX, clientY) => {
    if (!cardRef.current || opening) return;
    const r = cardRef.current.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
    cardRef.current.style.setProperty('--mx', `${clientX - r.left}px`);
    cardRef.current.style.setProperty('--my', `${clientY - r.top}px`);
    cardRef.current.style.transform = `perspective(1200px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 7).toFixed(2)}deg) translateZ(10px)`;
  };

  const handleCardMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    applyCardTilt(e.clientX, e.clientY);
  };

  const handleCardTouchStart = (e) => {
    const touch = e.touches[0];
    if (!touch || !cardRef.current) return;
    cardRef.current.dataset.touching = 'true';
    applyCardTilt(touch.clientX, touch.clientY);
  };

  const handleCardTouchMove = (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    applyCardTilt(touch.clientX, touch.clientY);
  };

  const handleCardLeave = () => {
    if (!cardRef.current) return;
    delete cardRef.current.dataset.touching;
    cardRef.current.style.transform =
      'perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
  };

  const handleInputChange = (e) => {
    const normalized = normalizeCode(e.target.value);
    setCode(normalized);
    if (!isAdminCode(normalized) && password) setPassword('');
    if (error) setError('');
    if (normalized.length > 0) onPrepareAudio?.();
  };

  const triggerDoorReveal = (guest, withMusic) => {
    setMatchedGuest(guest);
    onPrepareUnlock?.(guest, withMusic);
    spawnUnlockBurst();
    setOpening(true);
    playTempleBell();
    openTimerRef.current = window.setTimeout(() => {
      burstTriggeredRef.current = false;
      onUnlock(guest, withMusic);
    }, 900);
  };

  const unlockWith = async (withMusic) => {
    if (unlockingRef.current) return;
    const cleaned = normalizeCode(code);
    setCode(cleaned);

    if (!cleaned) {
      setError(t.gate.emptyError);
      setShakeKey((k) => k + 1);
      return;
    }

    const baseGuest = lookupGuest(cleaned);
    if (!baseGuest) {
      setError(t.gate.notFoundError);
      setShakeKey((k) => k + 1);
      return;
    }

    const isAdmin = isAdminCode(cleaned);
    if (isAdmin) {
      if (!password) {
        setError('Please enter the admin password.');
        setShakeKey((k) => k + 1);
        return;
      }
      const valid = await verifyAdminPassword(password);
      if (!valid) {
        setError('Incorrect admin password.');
        setShakeKey((k) => k + 1);
        return;
      }
    }

    const guest = isAdmin ? { ...baseGuest, isAdmin: true } : baseGuest;

    unlockingRef.current = true;
    setIsUnlocking(true);
    if (withMusic) onPrepareAudio?.();

    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const getCurrentHeight = () => (vv ? vv.height : window.innerHeight);
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const isInputFocused =
      inputFocusedRef.current ||
      activeEl === inputRef.current ||
      (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA'));
    const recentlyFocused = Date.now() - lastBlurTimeRef.current < 550;
    const viewportShrunk =
      restViewportRef.current.height > 0 && getCurrentHeight() < restViewportRef.current.height - 70;
    const isMobileEnv =
      typeof window !== 'undefined' &&
      (window.innerWidth < 1024 || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));

    if (inputRef.current && typeof inputRef.current.blur === 'function') {
      inputRef.current.blur();
    }
    if (activeEl && typeof activeEl.blur === 'function') {
      activeEl.blur();
    }

    const shouldWaitForKeyboard =
      viewportShrunk || ((isInputFocused || recentlyFocused) && isMobileEnv);

    if (!shouldWaitForKeyboard) {
      triggerDoorReveal(guest, withMusic);
      return;
    }

    let finished = false;
    let settleTimer = 0;
    let fallbackTimer = 0;
    let rafId = 0;

    const cleanup = () => {
      window.removeEventListener('resize', onViewportChange);
      vv?.removeEventListener('resize', onViewportChange);
      clearTimeout(settleTimer);
      clearTimeout(fallbackTimer);
      cancelAnimationFrame(rafId);
    };

    const completeUnlock = () => {
      if (finished) return;
      finished = true;
      cleanup();
      unlockCleanupRef.current = null;
      window.scrollTo(0, 0);
      rafId = requestAnimationFrame(() => {
        triggerDoorReveal(guest, withMusic);
      });
    };

    const onViewportChange = () => {
      if (finished) return;
      clearTimeout(settleTimer);
      const currentH = getCurrentHeight();
      const restored = currentH >= restViewportRef.current.height - 24;
      settleTimer = setTimeout(completeUnlock, restored ? 110 : 230);
    };

    window.addEventListener('resize', onViewportChange, { passive: true });
    vv?.addEventListener('resize', onViewportChange, { passive: true });
    fallbackTimer = setTimeout(completeUnlock, viewportShrunk ? 620 : 420);
    unlockCleanupRef.current = cleanup;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    unlockWith(true);
  };

  return (
    <AnimatePresence>
      {!isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Private Wedding Invitation Gate"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } }}
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-hidden pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:p-5"
          style={{ perspective: 1800 }}
        >
          {/* Left Carved Royal Maroon & Gold Temple Door */}
          <motion.div
            aria-hidden="true"
            animate={
              opening
                ? { rotateY: -84, x: '-104%', opacity: 0.08 }
                : { rotateY: 0, x: '0%', opacity: 1 }
            }
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
            style={{
              transformOrigin: 'left center',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="absolute inset-y-0 left-0 w-1/2 border-r-2 border-[#c89b3c]/70 bg-[radial-gradient(ellipse_at_right,rgba(200,155,60,0.16),transparent_62%),linear-gradient(120deg,#23040a_0%,#4a0d18_58%,#2d050d_100%)] shadow-[inset_-24px_0_70px_rgba(0,0,0,0.65)]"
          >
            <div className="pointer-events-none absolute inset-5 rounded-l-3xl border-y border-l border-[#f4d88a]/24 sm:inset-8" />
            <div className="pointer-events-none absolute inset-9 hidden rounded-l-2xl border-y border-l border-[#c89b3c]/18 sm:block" />
            <svg viewBox="0 0 80 80" className="absolute left-6 top-6 h-12 w-12 text-[#f4d88a]/38 sm:left-10 sm:top-10 sm:h-16 sm:w-16" fill="none">
              <path d="M4 76 V18 Q4 4 18 4 H76" stroke="currentColor" strokeWidth="1.4" />
              <path d="M16 54 V24 Q16 16 24 16 H54" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
              <circle cx="20" cy="20" r="2.5" fill="currentColor" />
            </svg>
            <svg viewBox="0 0 80 80" className="absolute bottom-6 left-6 h-12 w-12 -scale-y-100 text-[#f4d88a]/38 sm:bottom-10 sm:left-10 sm:h-16 sm:w-16" fill="none">
              <path d="M4 76 V18 Q4 4 18 4 H76" stroke="currentColor" strokeWidth="1.4" />
              <path d="M16 54 V24 Q16 16 24 16 H54" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
              <circle cx="20" cy="20" r="2.5" fill="currentColor" />
            </svg>
          </motion.div>

          {/* Right Carved Royal Maroon & Gold Temple Door */}
          <motion.div
            aria-hidden="true"
            animate={
              opening
                ? { rotateY: 84, x: '104%', opacity: 0.08 }
                : { rotateY: 0, x: '0%', opacity: 1 }
            }
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
            style={{
              transformOrigin: 'right center',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="absolute inset-y-0 right-0 w-1/2 border-l-2 border-[#c89b3c]/70 bg-[radial-gradient(ellipse_at_left,rgba(200,155,60,0.16),transparent_62%),linear-gradient(240deg,#23040a_0%,#4a0d18_58%,#2d050d_100%)] shadow-[inset_24px_0_70px_rgba(0,0,0,0.65)]"
          >
            <div className="pointer-events-none absolute inset-5 rounded-r-3xl border-y border-r border-[#f4d88a]/24 sm:inset-8" />
            <div className="pointer-events-none absolute inset-9 hidden rounded-r-2xl border-y border-r border-[#c89b3c]/18 sm:block" />
            <svg viewBox="0 0 80 80" className="absolute right-6 top-6 h-12 w-12 -scale-x-100 text-[#f4d88a]/38 sm:right-10 sm:top-10 sm:h-16 sm:w-16" fill="none">
              <path d="M4 76 V18 Q4 4 18 4 H76" stroke="currentColor" strokeWidth="1.4" />
              <path d="M16 54 V24 Q16 16 24 16 H54" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
              <circle cx="20" cy="20" r="2.5" fill="currentColor" />
            </svg>
            <svg viewBox="0 0 80 80" className="absolute bottom-6 right-6 h-12 w-12 scale-[-1] text-[#f4d88a]/38 sm:bottom-10 sm:right-10 sm:h-16 sm:w-16" fill="none">
              <path d="M4 76 V18 Q4 4 18 4 H76" stroke="currentColor" strokeWidth="1.4" />
              <path d="M16 54 V24 Q16 16 24 16 H54" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
              <circle cx="20" cy="20" r="2.5" fill="currentColor" />
            </svg>
          </motion.div>

          {/* Top Festive Toran */}
          <motion.div
            animate={opening ? { y: -70, opacity: 0 } : { y: 0, opacity: 0.92 }}
            transition={{ duration: 0.65 }}
            className="pointer-events-none absolute top-0 inset-x-0 z-[6]"
          >
            <FloralToran />
          </motion.div>

          {/* Swaying Antique-Gold Pearl Chimes */}
          <motion.div
            aria-hidden="true"
            animate={opening ? { y: -80, opacity: 0 } : { y: 0, opacity: 0.9 }}
            transition={{ duration: 0.7 }}
            className="pointer-events-none absolute inset-x-0 top-6 z-[3] flex justify-between px-6 sm:px-14"
          >
            {[
              { len: 'h-24 sm:h-32', delay: 0, rot: [-1.4, 1.4, -1.4] },
              { len: 'h-16 sm:h-24', delay: 0.6, rot: [1.2, -1.2, 1.2] },
            ].map((chime, idx) => (
              <div key={idx} className="flex items-start gap-4 sm:gap-7">
                {[0, 1].map((sub) => (
                  <motion.div
                    key={sub}
                    animate={{ rotate: sub === 0 ? chime.rot : chime.rot.slice().reverse() }}
                    transition={{
                      repeat: Infinity,
                      duration: 6.5 + sub * 1.4,
                      delay: chime.delay + sub * 0.4,
                      ease: 'easeInOut',
                    }}
                    style={{ transformOrigin: 'top center' }}
                    className="flex flex-col items-center"
                  >
                    <div
                      className={`w-px bg-gradient-to-b from-[#f4d88a]/75 via-[#c89b3c]/50 to-[#f4d88a]/90 ${
                        sub === 0 ? chime.len : 'h-14 sm:h-20'
                      }`}
                    />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f4d88a] shadow-[0_0_10px_rgba(244,216,138,0.95)]" />
                    <span className="mt-1 h-2.5 w-1.5 rounded-b-full rounded-t-sm bg-gradient-to-b from-[#f4d88a] to-[#9e7322] shadow-[0_0_12px_rgba(200,155,60,0.85)]" />
                  </motion.div>
                ))}
              </div>
            ))}
          </motion.div>

          {/* Layered Royal Horizon Ridge Silhouette with Gold Rim Lighting & Mist */}
          <motion.div
            aria-hidden="true"
            animate={opening ? { y: 90, opacity: 0, scale: 1.08 } : { y: 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[44vh] min-h-[240px] max-h-[420px]"
          >
            <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" className="h-full w-full" fill="none">
              <defs>
                <linearGradient id="gateRidgeFar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7a162a" stopOpacity="0.46" />
                  <stop offset="100%" stopColor="#1b0308" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id="gateRidgeMid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#520d1c" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#170207" stopOpacity="0.96" />
                </linearGradient>
                <linearGradient id="gateRidgeNear" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2a050c" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#140206" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="gateRidgeGoldEdge" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#c89b3c" stopOpacity="0" />
                  <stop offset="30%" stopColor="#e8c97a" stopOpacity="0.58" />
                  <stop offset="50%" stopColor="#fff3c4" stopOpacity="0.82" />
                  <stop offset="70%" stopColor="#e8c97a" stopOpacity="0.58" />
                  <stop offset="100%" stopColor="#c89b3c" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="gateMistBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f4d88a" stopOpacity="0" />
                  <stop offset="50%" stopColor="#c89b3c" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#23040a" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 320 L118 242 L245 278 L392 178 L538 232 L662 106 L720 64 L782 110 L908 214 L1056 168 L1192 254 L1338 212 L1440 272 L1440 420 L0 420 Z" fill="url(#gateRidgeFar)" />
              <path d="M392 178 L538 232 L662 106 L720 64 L782 110 L908 214 L1056 168" stroke="url(#gateRidgeGoldEdge)" strokeWidth="1.8" strokeLinejoin="round" />
              <rect x="0" y="215" width="1440" height="90" fill="url(#gateMistBand)" />
              <path d="M0 362 L175 266 L326 312 L505 224 L692 298 L874 238 L1042 294 L1215 248 L1365 304 L1440 282 L1440 420 L0 420 Z" fill="url(#gateRidgeMid)" />
              <path d="M0 388 L220 330 L432 372 L688 338 L955 376 L1196 334 L1440 368 L1440 420 L0 420 Z" fill="url(#gateRidgeNear)" />
            </svg>
            <motion.div
              animate={{ x: ['-6%', '6%', '-6%'] }}
              transition={{ repeat: Infinity, duration: 18, ease: 'easeInOut' }}
              style={{ willChange: 'transform', transform: 'translateZ(0)' }}
              className="pointer-events-none absolute inset-x-[-10%] bottom-10 h-32 bg-[radial-gradient(ellipse_55%_60%_at_50%_60%,rgba(244,216,138,0.16),rgba(122,22,42,0.1)_48%,transparent_74%)]"
            />
          </motion.div>

          {/* Expanding Unlock Golden Shockwave Ring */}
          {opening && (
            <span
              aria-hidden="true"
              className="animate-blessing-ripple pointer-events-none absolute z-[8] h-72 w-72 rounded-full border-2 border-[#f4d88a]/90"
            />
          )}

          {/* 60fps Live Silk Ribbons, Floating Golden Sky Diyas, Embers & Petals */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
          />

          {/* Centered Glowing Mandala Aura behind Portal Card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-[3] flex items-center justify-center"
          >
            <motion.div
              animate={opening ? { scale: 2.2, opacity: 0 } : { opacity: [0.55, 0.9, 0.55], scale: [0.96, 1.06, 0.96] }}
              transition={opening ? { duration: 0.85 } : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute h-[540px] w-[540px] sm:h-[780px] sm:w-[780px] rounded-full bg-[radial-gradient(circle_at_center,rgba(244,216,138,0.32)_0%,rgba(200,155,60,0.14)_40%,transparent_70%)]"
            />
            <motion.div
              animate={opening ? { opacity: 0, scale: 1.4 } : { rotate: 360, opacity: [0.22, 0.4, 0.22] }}
              transition={opening ? { duration: 0.7 } : { rotate: { duration: 110, repeat: Infinity, ease: 'linear' }, opacity: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' } }}
              className="absolute h-[520px] w-[520px] sm:h-[760px] sm:w-[760px]"
            >
              <img src={mandalaGoldClean} alt="" decoding="async" className="h-full w-full object-contain opacity-85 select-none" />
            </motion.div>
            <motion.div
              animate={opening ? { opacity: 0 } : { rotate: -360, opacity: [0.2, 0.38, 0.2] }}
              transition={opening ? { duration: 0.6 } : { rotate: { duration: 140, repeat: Infinity, ease: 'linear' }, opacity: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' } }}
              className="absolute h-[440px] w-[440px] sm:h-[660px] sm:w-[660px] text-[#F4D88A]"
            >
              <MandalaSvg className="h-full w-full" />
            </motion.div>
          </div>

          {/* Interactive 3D Floating GuestGate Portal Card — matches f:\trial structure! */}
          <motion.div
            key={shakeKey}
            initial={shakeKey > 0 ? { x: -10 } : { opacity: 0, y: 34, scale: 0.9, rotateX: 12 }}
            animate={
              opening
                ? { opacity: 0, scale: 1.15, y: -16, filter: 'blur(8px)' }
                : shakeKey > 0
                  ? { x: [0, -11, 11, -7, 7, -3, 3, 0], opacity: 1, y: 0, scale: 1 }
                  : { opacity: 1, y: 0, scale: 1, rotateX: 0 }
            }
            transition={{
              duration: opening ? 0.58 : shakeKey > 0 ? 0.45 : 1.0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative z-10 w-full max-w-[440px] sm:max-w-[476px]"
          >
            <div
              ref={cardRef}
              onPointerMove={handleCardMove}
              onPointerLeave={handleCardLeave}
              onTouchStart={handleCardTouchStart}
              onTouchMove={handleCardTouchMove}
              onTouchEnd={handleCardLeave}
              onTouchCancel={handleCardLeave}
              style={{
                '--card-glow': 'rgba(244, 216, 138, 0.85)',
                '--card-glow-2': 'rgba(154, 27, 50, 0.55)',
                '--card-border': 'rgba(200, 155, 60, 0.28)',
                '--card-ambient': 'rgba(200, 155, 60, 0.44)',
                transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="glow-card relative overflow-hidden rounded-[26px] sm:rounded-[32px] border border-[#C89B3C]/70 shadow-[0_30px_100px_rgba(0,0,0,0.75)]"
            >
              <span aria-hidden="true" className="glow-card-ring" />

              <div className="relative z-10 max-h-[calc(100svh-1.75rem)] overflow-y-auto overscroll-contain rounded-[26px] sm:rounded-[32px] bg-[#FAF3E4] bg-card-silk px-4 pt-3 pb-2 text-center [-webkit-overflow-scrolling:touch] sm:px-7 sm:pt-5 sm:pb-3 [@media(max-height:700px)]:pt-2.5 [@media(max-height:700px)]:pb-2 [@media(max-height:580px)]:pt-2 [@media(max-height:580px)]:pb-1.5">
                {/* Sweeping glass shimmer reflection */}
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                  <span className="royal-sheen absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(90deg,transparent,rgba(244,216,138,0.28),transparent)]" />
                </span>

                <div className="pointer-events-none absolute inset-2 sm:inset-3 rounded-[20px] sm:rounded-[24px] border border-[#C89B3C]/40" />
                <CornerOrnament className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 w-6 h-6 sm:w-7 sm:h-7 text-[#C89B3C]" />
                <CornerOrnament className="pointer-events-none absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 w-6 h-6 sm:w-7 sm:h-7 text-[#C89B3C]" flipX />
                <CornerOrnament className="pointer-events-none absolute bottom-2.5 left-2.5 sm:bottom-3.5 sm:left-3.5 w-6 h-6 sm:w-7 sm:h-7 text-[#C89B3C]" flipY />
                <CornerOrnament className="pointer-events-none absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-3.5 w-6 h-6 sm:w-7 sm:h-7 text-[#C89B3C]" flipX flipY />

                {/* 1. Language Switcher inside top of card — generous bottom clearance from rotating dashed crests */}
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, duration: 0.6 }}
                  className="relative z-20 mb-5 sm:mb-7 [@media(max-height:700px)]:mb-5 [@media(max-height:580px)]:mb-4 flex justify-center scale-[0.94] sm:scale-100 origin-center"
                >
                  <LanguageSwitcher variant="light" layoutKey="langPillGate" />
                </motion.div>

                {/* 2. Dual Deity Crests — Ganesha & Shreenathji (50/50 centered grid, cleared of rotating dashed corner!) */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2, duration: 0.7 }}
                  className="relative z-10 mx-auto mt-1 mb-1.5 sm:mb-2 [@media(max-height:700px)]:mb-1 grid w-full max-w-[320px] sm:max-w-[356px] grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-5"
                >
                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{ repeat: Infinity, duration: 4.6, ease: 'easeInOut' }}
                    style={{ willChange: 'transform' }}
                    className="flex flex-col items-center justify-self-center gap-1.5 text-center"
                  >
                    <div className="relative flex h-[44px] w-[44px] min-[390px]:h-[50px] min-[390px]:w-[50px] sm:h-[60px] sm:w-[60px] [@media(max-height:600px)]:h-[38px] [@media(max-height:600px)]:w-[38px] items-center justify-center rounded-xl sm:rounded-2xl border border-[#C89B3C]/65 bg-[#FFFDF8] p-1 sm:p-1.5 shadow-[0_6px_18px_rgba(92,16,32,0.16)]">
                      <motion.span
                        aria-hidden="true"
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
                        style={{ willChange: 'transform' }}
                        className="pointer-events-none absolute -inset-1 rounded-xl sm:rounded-2xl border border-dashed border-[#C89B3C]/55"
                      />
                      <img
                        src={ganeshaIdolImg}
                        alt="Shri Ganesh Ji"
                        className="block h-full w-full rounded-lg sm:rounded-xl object-contain mix-blend-multiply"
                      />
                    </div>
                    <span className="font-sanskrit text-center text-[8.5px] min-[390px]:text-[9.5px] leading-tight text-[#7A162A] sm:text-[10px]">
                      {t.header.ganesha}
                    </span>
                  </motion.div>

                  <div className="mt-1.5 h-10 sm:mt-2 sm:h-14 [@media(max-height:600px)]:h-8 w-px self-start bg-gradient-to-b from-transparent via-[#C89B3C]/75 to-transparent" />

                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{ repeat: Infinity, duration: 4.6, delay: 0.6, ease: 'easeInOut' }}
                    style={{ willChange: 'transform' }}
                    className="flex flex-col items-center justify-self-center gap-1.5 text-center"
                  >
                    <div className="relative flex h-[44px] w-[44px] min-[390px]:h-[50px] min-[390px]:w-[50px] sm:h-[60px] sm:w-[60px] [@media(max-height:600px)]:h-[38px] [@media(max-height:600px)]:w-[38px] items-center justify-center rounded-xl sm:rounded-2xl border border-[#C89B3C]/65 bg-[#FFFDF8] p-1 sm:p-1.5 shadow-[0_6px_18px_rgba(92,16,32,0.16)]">
                      <motion.span
                        aria-hidden="true"
                        animate={{ rotate: -360 }}
                        transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
                        style={{ willChange: 'transform' }}
                        className="pointer-events-none absolute -inset-1 rounded-xl sm:rounded-2xl border border-dashed border-[#7A162A]/35"
                      />
                      <img
                        src={shreenathjiIdolImg}
                        alt="Shreenathji Bapa"
                        style={{ transform: 'translateX(6%) scale(1.06)' }}
                        className="block h-full w-full rounded-lg sm:rounded-xl object-contain"
                      />
                    </div>
                    <span className="font-sanskrit text-center text-[8.5px] min-[390px]:text-[9.5px] leading-tight text-[#7A162A] sm:text-[10px]">
                      {t.header.shreenathji}
                    </span>
                  </motion.div>
                </motion.div>

                {/* 3. Stacked Couple Title Lockup (switches inline on very short landscape phones!) */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, duration: 0.7 }}
                  className="relative z-10 mt-0.5 sm:mt-1"
                >
                  <div className="flex flex-col items-center justify-center leading-tight [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:gap-2">
                    <span
                      className={`gold-shimmer-text inline-block px-2 pt-0.5 pb-0.5 ${
                        lang === 'en'
                          ? 'font-display text-[1.5rem] min-[390px]:text-[1.75rem] sm:text-[2.25rem] [@media(max-height:660px)]:text-[1.35rem] [@media(max-height:560px)]:text-[1.15rem] tracking-[0.06em] leading-[1.15]'
                          : 'font-display text-[1.45rem] min-[390px]:text-[1.65rem] sm:text-3xl font-semibold tracking-wide leading-[1.2]'
                      }`}
                    >
                      {t.gate.brideShort}
                    </span>
                    <span className="-my-1 font-script text-xl min-[390px]:text-2xl sm:text-[28px] [@media(max-height:520px)]:my-0 text-[#9E7322]">
                      {t.gate.joiner}
                    </span>
                    <span
                      className={`gold-shimmer-text inline-block px-2 pt-0.5 pb-0.5 ${
                        lang === 'en'
                          ? 'font-display text-[1.5rem] min-[390px]:text-[1.75rem] sm:text-[2.25rem] [@media(max-height:660px)]:text-[1.35rem] [@media(max-height:560px)]:text-[1.15rem] tracking-[0.06em] leading-[1.15]'
                          : 'font-display text-[1.45rem] min-[390px]:text-[1.65rem] sm:text-3xl font-semibold tracking-wide leading-[1.2]'
                      }`}
                    >
                      {t.gate.groomShort}
                    </span>
                  </div>
                </motion.div>

                <GoldDivider className="relative z-10 my-1.5 sm:my-2.5 [@media(max-height:660px)]:my-1" />

                {/* 4. Private Code Verification Form (f:\trial structure) */}
                <motion.form
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.36, duration: 0.65 }}
                  onSubmit={handleSubmit}
                  className="relative z-10 space-y-2 sm:space-y-2.5"
                  noValidate
                >
                  <label
                    htmlFor="invite-code-input"
                    className="inline-flex items-center justify-center gap-1.5 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.2em] text-[#5C1020] leading-tight"
                  >
                    <Lock className="h-3 w-3 shrink-0 text-[#9E7322]" />
                    <span>{t.gate.inputLabel}</span>
                  </label>

                  <div className="relative mx-auto max-w-[310px]">
                    <KeyRound
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E7322]"
                      aria-hidden="true"
                    />
                    <input
                      ref={inputRef}
                      id="invite-code-input"
                      name="inviteCode"
                      type="text"
                      inputMode="text"
                      enterKeyHint="go"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      autoComplete="off"
                      readOnly={isUnlocking}
                      style={{ textTransform: 'none' }}
                      value={code}
                      onFocus={() => {
                        inputFocusedRef.current = true;
                      }}
                      onBlur={() => {
                        inputFocusedRef.current = false;
                        lastBlurTimeRef.current = Date.now();
                      }}
                      onChange={handleInputChange}
                      placeholder={t.gate.placeholder || 'Enter your lowercase code'}
                      aria-invalid={Boolean(error)}
                      className="w-full rounded-full border border-[#C89B3C]/75 bg-[#FFFDF8] py-2 sm:py-2.5 pl-10 pr-4 text-center text-base font-medium tracking-[0.05em] text-[#2D1418] shadow-inner placeholder:text-[#9E7E7A]/70 transition focus:border-[#7A162A] focus:outline-none focus:ring-2 focus:ring-[#C89B3C]/50 sm:text-sm"
                    />
                  </div>

                  {/* Admin Password Field (shown ONLY for admin codes: pooja / sonu) */}
                  <AnimatePresence>
                    {requiresPassword && (
                      <motion.div
                        key="admin-password-box"
                        initial={{ opacity: 0, height: 0, y: -6 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -6 }}
                        transition={{ duration: 0.22 }}
                        className="mx-auto max-w-[310px] overflow-hidden pt-1"
                      >
                        <div className="mb-1 flex items-center justify-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#7A162A]">
                          <Shield className="h-3 w-3 text-[#9E7322]" />
                          <span>Host Admin Password</span>
                        </div>
                        <div className="relative">
                          <Lock
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E7322]"
                            aria-hidden="true"
                          />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            name="adminPassword"
                            autoComplete="current-password"
                            readOnly={isUnlocking}
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder="Enter admin password"
                            className="w-full rounded-full border border-[#7A162A]/60 bg-[#FFFDF8] py-2 sm:py-2.5 pl-10 pr-10 text-center text-base font-medium tracking-[0.06em] text-[#2D1418] shadow-inner placeholder:text-[#9E7E7A]/75 transition focus:border-[#7A162A] focus:outline-none focus:ring-2 focus:ring-[#C89B3C]/50 sm:text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-[#6B474B] hover:text-[#4A0D18]"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Live Match / Error / Date & Place Pill */}
                  <AnimatePresence mode="wait">
                    {liveMatch ? (
                      <motion.div
                        key="matched"
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="mx-auto max-w-[320px] rounded-2xl border border-[#C89B3C]/70 bg-[#FFFDF8] px-3 py-1.5 text-center shadow-xs"
                      >
                        <p className="inline-flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
                          <Check className="h-3 w-3" />
                          <span>{verifiedText}</span>
                        </p>
                        <p className="font-editorial mt-0.5 text-base sm:text-lg font-bold text-[#4A0D18] leading-snug">
                          {t.welcome.greetingFor(liveMatch)}
                        </p>
                      </motion.div>
                    ) : error ? (
                      <motion.p
                        key="error"
                        role="alert"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="inline-flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium text-[#7A162A] leading-snug"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{error}</span>
                      </motion.p>
                    ) : null}
                  </AnimatePresence>

                  {/* Primary & Silent Entry Buttons */}
                  <div className="flex flex-col items-center gap-1 pt-0.5">
                    <button
                      type="submit"
                      disabled={isUnlocking}
                      aria-busy={isUnlocking}
                      className="group relative cursor-pointer inline-flex w-full max-w-[310px] items-center justify-center gap-2 overflow-hidden rounded-full border border-[#E8C97A]/75 bg-gradient-to-r from-[#5C1020] via-[#7A162A] to-[#5C1020] px-5 py-2.5 sm:py-3 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#FAF4E8] shadow-[0_12px_32px_rgba(92,16,32,0.34)] transition duration-300 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 disabled:opacity-70"
                    >
                      <span className="absolute inset-0 -translate-x-full bg-[linear-gradient(110deg,transparent,rgba(255,244,207,0.34),transparent)] transition-transform duration-700 group-hover:translate-x-full" />
                      <Music2 className="relative z-10 h-3.5 w-3.5 shrink-0 text-[#F4D88A]" />
                      <span className="relative z-10 truncate">
                        {opening && matchedGuest
                          ? matchedGuest.names || t.gate.unlockBtn
                          : t.gate.unlockBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-enter-silent="true"
                      onClick={() => unlockWith(false)}
                      disabled={isUnlocking}
                      className="cursor-pointer py-0.5 text-[10px] sm:text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#6B474B] underline-offset-4 transition hover:text-[#4A0D18] hover:underline"
                    >
                      {enterSilentText}
                    </button>
                  </div>
                </motion.form>

                {/* 5. Compliments & Crafted By inside Card */}
                <p className="relative z-10 mt-2 sm:mt-2.5 text-[9.5px] sm:text-[10px] tracking-[0.03em] text-[#6B474B] leading-snug [@media(max-height:580px)]:hidden">
                  {t.rsvp.complimentsLabel}: {t.rsvp.complimentsNames}
                </p>

                <div className="relative z-10 mt-2.5 border-t border-[#C89B3C]/30 flex items-center justify-center py-2.5 sm:py-3">
                  <CraftedByCredit variant="light" />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
