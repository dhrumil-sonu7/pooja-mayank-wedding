import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig } from 'motion/react';
import { isAdminCode } from './data/adminConfig';
import { lookupGuest, normalizeCode } from './data/guests';
import AdminControlsPanel from './components/AdminControlsPanel';
import GuestGate from './components/GuestGate';
import NamasteIntroOverlay from './components/NamasteIntroOverlay';
import SacredJourney3D from './components/SacredJourney3D';
import SacredHeader from './components/SacredHeader';
import HeroSection from './components/HeroSection';
import ScratchCard from './components/ScratchCard';
import ScheduleSection from './components/ScheduleSection';
import BlessingsSection from './components/BlessingsSection';
import RsvpSection from './components/RsvpSection';
import FooterRsvp from './components/FooterRsvp';
import HostBlessingsVault from './components/HostBlessingsVault';
import { RoyalAtmosphere, ScrollJourneyConnector } from './components/MandalaDecor';
import Petals from './components/Petals';
import MusicToggle from './components/MusicToggle';
import { createWeddingAudioController } from './utils/shehnaiAudio';
import { subscribeItineraryZone } from './utils/itineraryZone';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import bridePhoto from '../assets/images/bride.jpeg';
import groomPhoto from '../assets/images/groom.jpeg';
import couplePhotoDefault from '../assets/images/couple.jpeg';
import mandalaGoldClean from '../assets/images/mandala-gold-clean.png';
import ganeshaIdolImg from '../assets/icons/ganesha-idol.jpg';
import shreenathjiIdolImg from '../assets/icons/shreenathji-idol.jpg';

function getNavigationType() {
  if (typeof window === 'undefined') return 'navigate';
  try {
    const navEntries = window.performance?.getEntriesByType?.('navigation');
    if (navEntries && navEntries.length > 0) {
      return navEntries[0].type;
    }
    if (window.performance?.navigation?.type === 1) return 'reload';
    if (window.performance?.navigation?.type === 2) return 'back_forward';
  } catch {
    return 'navigate';
  }
  return 'navigate';
}

function clearInviteUrlParams() {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (params.has('code') || window.location.hash) {
    const url = new URL(window.location.href);
    url.searchParams.delete('code');
    url.hash = '';
    window.history.replaceState({}, '', url.toString());
  }
}

function resolveInitialState() {
  if (typeof window === 'undefined') {
    return { guest: null, phase: 'gate', initialCode: '', initialError: '', isHostVault: false };
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('host') === 'blessings') {
    return { guest: null, phase: 'host', initialCode: '', initialError: '', isHostVault: true };
  }

  // Reloads and restored/back-forward browser sessions always restart at the Guest Gate
  const navType = getNavigationType();
  if (navType === 'reload' || navType === 'back_forward') {
    clearInviteUrlParams();
    return { guest: null, phase: 'gate', initialCode: '', initialError: '', isHostVault: false };
  }

  const rawCode = params.get('code');
  if (!rawCode) {
    return { guest: null, phase: 'gate', initialCode: '', initialError: '', isHostVault: false };
  }

  const normalized = normalizeCode(rawCode);
  if (isAdminCode(normalized)) {
    return {
      guest: null,
      phase: 'gate',
      initialCode: normalized,
      initialError: '',
      isHostVault: false,
    };
  }
  const matched = lookupGuest(normalized);
  if (matched) {
    return {
      guest: matched,
      phase: 'welcome',
      initialCode: normalized,
      initialError: '',
      isHostVault: false,
    };
  }

  return {
    guest: null,
    phase: 'gate',
    initialCode: normalized,
    initialError: `Invite code "${normalized}" was not recognized. Please enter a valid lowercase code.`,
    isHostVault: false,
  };
}

function AppContent() {
  const { t } = useLanguage();
  const [initial] = useState(resolveInitialState);
  const [guest, setGuest] = useState(initial.guest);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [previewGuest, setPreviewGuest] = useState(null);
  const effectiveGuest = previewGuest || guest;
  const [phase, setPhase] = useState(initial.phase); // 'gate' | 'welcome' | 'main' | 'host'
  const [showNamaste, setShowNamaste] = useState(initial.phase === 'welcome');
  const [mainSectionsReady, setMainSectionsReady] = useState(initial.phase === 'main');
  const [welcomeKey, setWelcomeKey] = useState(0);
  const [musicMuted, setMusicMuted] = useState(false);
  const wasPlayingBeforeRecordRef = useRef(false);
  const wasPlayingBeforeHideRef = useRef(false);
  const userMutedRef = useRef(false);
  const actualPlayingRef = useRef(false);
  const audioRef = useRef(null);
  const startAudioRef = useRef(() => {});

  useEffect(() => {
    const controller = createWeddingAudioController();
    audioRef.current = controller;
    if (initial.isHostVault) {
      return () => {
        controller.destroy();
      };
    }

    let cancelled = false;
    let listenersAttached = false;

    const removeGestureListeners = () => {
      if (!listenersAttached) return;
      listenersAttached = false;
      window.removeEventListener('click', handleFirstInteraction, true);
      window.removeEventListener('touchend', handleFirstInteraction, true);
      window.removeEventListener('pointerup', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
      window.removeEventListener('input', handleFirstInteraction, true);
    };

    const attachGestureListeners = () => {
      if (listenersAttached) return;
      listenersAttached = true;
      window.addEventListener('click', handleFirstInteraction, { capture: true, passive: true });
      window.addEventListener('touchend', handleFirstInteraction, { capture: true, passive: true });
      window.addEventListener('pointerup', handleFirstInteraction, { capture: true, passive: true });
      window.addEventListener('keydown', handleFirstInteraction, { capture: true, passive: true });
      window.addEventListener('input', handleFirstInteraction, { capture: true, passive: true });
    };

    const startAudioNow = () => {
      if (cancelled || userMutedRef.current) return;
      const playPromise = controller.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then((ok) => {
          if (!cancelled && ok) {
            actualPlayingRef.current = true;
            setMusicMuted(false);
            removeGestureListeners();
          }
        });
      }
    };
    startAudioRef.current = startAudioNow;

    function handleFirstInteraction(e) {
      if (userMutedRef.current) {
        removeGestureListeners();
        return;
      }
      if (e?.target?.closest?.('[data-testid="shehnai-audio-toggle"], [data-enter-silent="true"]')) {
        return;
      }
      startAudioNow();
    }

    // Stop music immediately when closing/leaving browser or hiding tab
    const handlePageHide = () => {
      wasPlayingBeforeHideRef.current = false;
      actualPlayingRef.current = false;
      controller.stop();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        wasPlayingBeforeHideRef.current = actualPlayingRef.current && !userMutedRef.current;
        if (actualPlayingRef.current) {
          actualPlayingRef.current = false;
          controller.pause();
        }
      } else if (wasPlayingBeforeHideRef.current && !userMutedRef.current) {
        wasPlayingBeforeHideRef.current = false;
        startAudioNow();
      }
    };

    // Restart cleanly at Guest Gate if browser restores a frozen BFCache snapshot
    const handlePageShow = (e) => {
      if (!e.persisted) return;
      clearInviteUrlParams();
      wasPlayingBeforeHideRef.current = false;
      userMutedRef.current = false;
      actualPlayingRef.current = false;
      controller.stop();
      setMusicMuted(false);
      setGuest(null);
      setShowNamaste(false);
      setMainSectionsReady(false);
      setPhase('gate');
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      attachGestureListeners();
    };

    attachGestureListeners();
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Safe autoplay probe on open (keeps gesture listener armed so first click/type connects crossfade graph)
    controller.tryAutoplay().then((ok) => {
      if (!cancelled && ok) {
        actualPlayingRef.current = true;
        setMusicMuted(false);
      }
    });

    return () => {
      cancelled = true;
      startAudioRef.current = () => {};
      removeGestureListeners();
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      controller.destroy();
    };
  }, [initial.isHostVault]);

  // Pre-decode invitation images, deity posters & Namaste welcome video while guest is on the gate
  useEffect(() => {
    if (phase !== 'gate' || typeof window === 'undefined') return;
    let cancelled = false;
    let preloadVideo = null;
    const warmTimer = setTimeout(() => {
      if (cancelled) return;
      const urls = [
        mandalaGoldClean,
        ganeshaIdolImg,
        shreenathjiIdolImg,
        bridePhoto,
        groomPhoto,
        couplePhotoDefault,
        '/assets/art/kailash-parvat-panorama.jpg',
        '/assets/art/shiv-parvati-blessing-poster.jpg',
        '/assets/art/ganesh-greeting-poster.jpg',
      ];
      urls.forEach((src) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      });

      preloadVideo = document.createElement('video');
      preloadVideo.preload = 'metadata';
      preloadVideo.muted = true;
      preloadVideo.playsInline = true;
      preloadVideo.src = '/videos/bride-groom-namaste.mp4';
      preloadVideo.load();
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(warmTimer);
      if (preloadVideo) {
        try {
          preloadVideo.pause();
          preloadVideo.removeAttribute('src');
          preloadVideo.load();
        } catch {
          // ignore
        }
        preloadVideo = null;
      }
    };
  }, [phase]);

  const toggleMusic = useCallback(async () => {
    if (!audioRef.current) return;
    if (!musicMuted) {
      userMutedRef.current = true;
      actualPlayingRef.current = false;
      audioRef.current.pause();
      setMusicMuted(true);
    } else {
      userMutedRef.current = false;
      setMusicMuted(false);
      const ok = await audioRef.current.play();
      if (ok) {
        actualPlayingRef.current = true;
      }
    }
  }, [musicMuted]);

  useEffect(() => {
    if (phase !== 'main') {
      audioRef.current?.setZone('main');
      return undefined;
    }
    return subscribeItineraryZone(true, (inItinerary) => {
      audioRef.current?.setZone(inItinerary ? 'itinerary' : 'main');
    });
  }, [phase]);

  // Pause off-screen shimmering gold-clip text repaints (keeps 100% identical shimmer on visible headings!)
  useEffect(() => {
    if (phase !== 'main' || showNamaste || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.dataset.offscreen = entry.isIntersecting ? 'false' : 'true';
        }
      },
      { rootMargin: '80px 0px 80px 0px', threshold: 0.01 },
    );
    const timer = window.setTimeout(() => {
      document
        .querySelectorAll('.gold-shimmer-text, .gold-foil-text-light')
        .forEach((el) => obs.observe(el));
    }, 150);
    return () => {
      window.clearTimeout(timer);
      obs.disconnect();
    };
  }, [phase, showNamaste, mainSectionsReady]);

  // Pause CPU-painted background-clip text shimmer strictly during active scroll bursts (zero visual loss!)
  useEffect(() => {
    if (phase !== 'main' || showNamaste) return undefined;
    let timer = 0;
    const onScroll = () => {
      if (document.documentElement.dataset.scrolling !== 'true') {
        document.documentElement.dataset.scrolling = 'true';
      }
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        delete document.documentElement.dataset.scrolling;
        timer = 0;
      }, 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer) window.clearTimeout(timer);
      delete document.documentElement.dataset.scrolling;
    };
  }, [phase, showNamaste]);

  // Lock background scroll while GuestGate or NamasteIntroOverlay is active
  useEffect(() => {
    if (phase === 'gate' || showNamaste) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [phase, showNamaste]);

  // Lenis buttery smooth wheel scrolling (matches f:\trial exactly; native touch momentum on mobile!)
  useEffect(() => {
    if (initial.isHostVault || phase !== 'main' || showNamaste) return undefined;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const lenis = new Lenis({
      duration: 0.65,
      wheelMultiplier: 0.78,
      easing: (tVal) => Math.min(1, 1.001 - Math.pow(2, -10 * tVal)),
      smoothWheel: true,
      syncTouch: false,
    });
    window.__lenis = lenis;

    let rafId = 0;
    const raf = (time) => {
      rafId = 0;
      if (document.hidden) return;
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = requestAnimationFrame(raf);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(raf);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      if (window.__lenis === lenis) delete window.__lenis;
      lenis.destroy();
    };
  }, [initial.isHostVault, phase, showNamaste]);

  const prepareAudio = useCallback(() => {
    if (!userMutedRef.current && !audioRef.current?.isPlaying()) {
      startAudioRef.current();
    }
  }, []);

  // Mount NamasteIntroOverlay immediately underneath GuestGate as doors begin parting
  const handlePrepareUnlock = useCallback((unlockedGuest) => {
    setGuest(unlockedGuest);
    setWelcomeKey((k) => k + 1);
    setShowNamaste(true);
    setMainSectionsReady(true);
  }, []);

  const handleUnlock = useCallback(async (unlockedGuest, withMusic = true) => {
    // Strip ?code= / #hash once unlocked so reopening a closed/restored browser restarts at GuestGate
    clearInviteUrlParams();
    setGuest(unlockedGuest);
    setAdminAuthenticated(Boolean(unlockedGuest?.isAdmin));
    setPreviewGuest(null);
    setShowNamaste(true);
    setMainSectionsReady(true);
    setPhase('welcome');
    window.scrollTo(0, 0);
    if (!withMusic) {
      userMutedRef.current = true;
      actualPlayingRef.current = false;
      audioRef.current?.pause();
      setMusicMuted(true);
      return;
    }
    if (audioRef.current && !userMutedRef.current && !audioRef.current.isPlaying()) {
      const ok = await audioRef.current.play();
      if (ok) {
        actualPlayingRef.current = true;
        setMusicMuted(false);
      }
    }
  }, []);

  const handleWelcomeComplete = useCallback(() => {
    setShowNamaste(false);
    setMainSectionsReady(true);
    setPhase('main');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  const handleReplayWelcome = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setWelcomeKey((k) => k + 1);
    setShowNamaste(true);
    setPhase('welcome');
  }, []);

  const handleAdminLogout = useCallback(() => {
    clearInviteUrlParams();
    setAdminAuthenticated(false);
    setPreviewGuest(null);
    setGuest(null);
    setShowNamaste(false);
    setMainSectionsReady(false);
    setPhase('gate');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  const handleBeforeMediaRecord = useCallback(() => {
    wasPlayingBeforeRecordRef.current = !musicMuted && actualPlayingRef.current;
    if (actualPlayingRef.current && audioRef.current) {
      actualPlayingRef.current = false;
      audioRef.current.pause();
      setMusicMuted(true);
    }
  }, [musicMuted]);

  const handleAfterMediaRecord = useCallback(async () => {
    if (wasPlayingBeforeRecordRef.current && audioRef.current && !userMutedRef.current) {
      setMusicMuted(false);
      const ok = await audioRef.current.play();
      if (ok) actualPlayingRef.current = true;
    }
  }, []);

  if (initial.isHostVault) {
    return (
      <MotionConfig reducedMotion="user">
        <HostBlessingsVault />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Petals active={phase === 'main' && !showNamaste} trackItinerary={phase === 'main'} />

      {/* STAGE 1: Private GuestGate with Carved Temple Doors & Live Canvas (z-110) */}
      <GuestGate
        initialCode={initial.initialCode}
        initialError={initial.initialError}
        isOpen={phase !== 'gate'}
        onPrepareAudio={prepareAudio}
        onPrepareUnlock={handlePrepareUnlock}
        onUnlock={handleUnlock}
      />

      {/* STAGE 2: Full-Screen Bride & Groom Namaste Welcome Cinema (z-100) */}
      <NamasteIntroOverlay
        key={welcomeKey}
        visible={showNamaste}
        guest={guest}
        onComplete={handleWelcomeComplete}
      />

      {/* STAGE 3: SacredJourney3D -> Royal Wedding Invitation */}
      {guest && (
        <div
          className={`relative isolate min-h-dvh ${
            phase === 'gate' || showNamaste ? 'pointer-events-none opacity-0' : ''
          }`}
          aria-hidden={phase === 'gate' || showNamaste}
        >
          {/* Fixed GPU-cached palace damask backdrop (1 viewport tall instead of repainting 10,000px!) */}
          <div
            aria-hidden="true"
            className="bg-royal-palace pointer-events-none fixed inset-0 z-0"
            style={{ contain: 'strict', transform: 'translateZ(0)' }}
          />
          {/* Full-screen pinned 480vh 3D deity journey (unobstructed by SacredHeader) */}
          <SacredJourney3D
            guest={guest}
            soundEnabled={!musicMuted}
            active={phase === 'main' && !showNamaste}
          />

          {/* Existing Royal Ivory/Maroon/Gold Wedding Invitation Content */}
          {phase === 'main' && !showNamaste && <RoyalAtmosphere />}
          <div className="relative z-10 overflow-x-clip">
            <SacredHeader />
            <main>
              <HeroSection
                guest={effectiveGuest}
                onReplayWelcome={handleReplayWelcome}
              />
              {mainSectionsReady && (
                <>
                  <ScratchCard guest={effectiveGuest} />
                  <ScrollJourneyConnector label={t.schedule.eyebrow} />
                  <ScheduleSection guest={effectiveGuest} />
                  <BlessingsSection
                    guest={effectiveGuest}
                    onBeforeMediaRecord={handleBeforeMediaRecord}
                    onAfterMediaRecord={handleAfterMediaRecord}
                  />
                  <ScrollJourneyConnector label={t.schedule.connectors.toRsvp} />
                  <RsvpSection guest={effectiveGuest} />
                </>
              )}
            </main>
            {mainSectionsReady && <FooterRsvp guest={effectiveGuest} />}
          </div>
        </div>
      )}

      {adminAuthenticated && phase === 'main' && !showNamaste && (
        <AdminControlsPanel
          adminUser={guest}
          previewGuest={previewGuest}
          onSelectPreview={(nextGuest) => {
            setPreviewGuest(nextGuest);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onResetPreview={() => setPreviewGuest(null)}
          onLogout={handleAdminLogout}
        />
      )}

      <MusicToggle playing={!musicMuted} onToggle={toggleMusic} />
    </MotionConfig>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
