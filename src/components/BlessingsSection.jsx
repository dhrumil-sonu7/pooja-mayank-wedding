import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Feather,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { GOOGLE_DRIVE_SCRIPT_URL, submitBlessing } from '../data/blessingsConfig';
import { deleteBlessing, loadAllBlessings, saveBlessing } from '../utils/blessingsStore';
import { useLanguage } from '../context/LanguageContext';
import GlowCard from './GlowCard';
import ScrollStage3D from './ScrollStage3D';
import { CornerOrnament, GoldDivider } from './MandalaDecor';

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickSupportedMime(kind) {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates =
    kind === 'video'
      ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['audio/mp4', 'audio/mpeg', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

export default function BlessingsSection({ guest, onBeforeMediaRecord, onAfterMediaRecord }) {
  const { lang, t } = useLanguage();
  const tb = t.blessings;

  const extraCopy = useMemo(
    () =>
      lang === 'gu'
        ? {
            eyebrow: '॥ સ્નેહભર્યા આશીર્વાદ ॥',
            relationLabel: 'સંબંધ / પરિવાર',
            relationPh: 'દા.ત., કાકા કે કાકી, મિત્ર, પડોશી',
            defaultRelation: 'પરિવાર અને સ્નેહીજન',
            badgeText: 'લેખિત આશીર્વાદ',
            badgeAudio: 'ઓડિયો આશીર્વાદ',
            badgeVideo: 'વીડિયો આશીર્વાદ',
            submitWallBtn: 'આશીર્વાદ મોકલો અને પ્રકાશિત કરો',
            driveConnected: 'Google Drive આશીર્વાદ કલેક્ટર (ઓડિયો / વીડિયો / ટેક્સ્ટ) સાથે જોડાયેલ.',
            localNote: 'આપના આશીર્વાદ આ બ્રાઉઝરમાં પણ સચવાઈ રહેશે.',
          }
        : lang === 'hi'
          ? {
              eyebrow: '॥ स्नेहपूर्ण आशीर्वाद ॥',
              relationLabel: 'संबंध / परिवार',
              relationPh: 'जैसे, चाचा या चाची, मित्र, शुभचिंतक',
              defaultRelation: 'परिवार एवं शुभचिंतक',
              badgeText: 'लिखित आशीर्वाद',
              badgeAudio: 'ऑडियो आशीर्वाद',
              badgeVideo: 'वीडियो आशीर्वाद',
              submitWallBtn: 'आशीर्वाद भेजें व प्रकाशित करें',
              driveConnected: 'Google Drive आशीर्वाद संग्राहक (ऑडियो / वीडियो / टेक्स्ट) से जुड़ा है।',
              localNote: 'आपके आशीर्वाद इस ब्राउज़र में भी सहेजे जाएँगे।',
            }
          : {
              eyebrow: 'Blessings Wall',
              relationLabel: 'Relation / Family',
              relationPh: 'e.g., Uncle & Aunt, College Friend',
              defaultRelation: 'Family & Well-Wisher',
              badgeText: 'Written Blessing',
              badgeAudio: 'Voice Blessing',
              badgeVideo: 'Video Blessing',
              submitWallBtn: 'Post Blessing & Send',
              driveConnected: 'Connected to Google Drive Blessings Collector (Audio / Video / Text).',
              localNote: 'Your blessings are also preserved right here on the wall.',
            },
    [lang],
  );

  const [tab, setTab] = useState('text'); // 'text' | 'audio' | 'video' (matches f:\trial)
  const [blessings, setBlessings] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [author, setAuthor] = useState(
    guest && !guest.isGeneral && guest.names ? guest.names : '',
  );
  const [relation, setRelation] = useState('');
  const [message, setMessage] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Audio recording state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState('');
  const [audioSec, setAudioSec] = useState(0);
  const [audioLevels, setAudioLevels] = useState(() => Array(14).fill(18));
  const audioRecorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioTimerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const audioRafRef = useRef(0);
  const audioFileInputRef = useRef(null);

  // Video recording state
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [videoBlob, setVideoBlob] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [videoSec, setVideoSec] = useState(0);
  const liveVideoRef = useRef(null);
  const videoRecorderRef = useRef(null);
  const videoStreamRef = useRef(null);
  const videoChunksRef = useRef([]);
  const videoTimerRef = useRef(null);
  const videoFileInputRef = useRef(null);

  useEffect(() => {
    loadAllBlessings().then(setBlessings);
  }, []);

  useEffect(() => {
    if (guest && !guest.isGeneral && guest.names && !author) {
      setAuthor(guest.names);
    }
  }, [guest]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      if (audioTimerRef.current) clearInterval(audioTimerRef.current);
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
      if (audioRafRef.current) cancelAnimationFrame(audioRafRef.current);
      audioCtxRef.current?.close?.().catch(() => {});
      audioStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      videoStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, [audioPreviewUrl, videoPreviewUrl]);

  useEffect(() => {
    if (cameraReady && liveVideoRef.current && videoStreamRef.current) {
      liveVideoRef.current.setAttribute('webkit-playsinline', 'true');
      liveVideoRef.current.srcObject = videoStreamRef.current;
      liveVideoRef.current.play().catch(() => {});
    }
  }, [cameraReady]);

  const showNotice = (msg) => {
    setSavedNotice(msg);
    setErrorMsg('');
    window.setTimeout(() => setSavedNotice(''), 4200);
  };

  // --- Audio Recording ---
  const stopAudioMeter = () => {
    if (audioRafRef.current) {
      cancelAnimationFrame(audioRafRef.current);
      audioRafRef.current = 0;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const startAudioRecording = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Live microphone recording is unavailable here. Tap Upload Audio to attach a voice note.');
      return;
    }
    try {
      onBeforeMediaRecord?.();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];

      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        src.connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const tickBars = () => {
          analyser.getByteFrequencyData(dataArr);
          setAudioLevels(
            Array.from({ length: 14 }, (_, idx) => {
              const val = dataArr[idx % dataArr.length] || 0;
              return Math.max(14, Math.min(100, Math.round((val / 255) * 100) + 14));
            }),
          );
          audioRafRef.current = requestAnimationFrame(tickBars);
        };
        audioRafRef.current = requestAnimationFrame(tickBars);
      }

      const mimeType = pickSupportedMime('audio');
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      audioRecorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data?.size > 0) audioChunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: rec.mimeType || mimeType || 'audio/webm' });
        stopAudioMeter();
        stream.getTracks().forEach((tr) => tr.stop());
        onAfterMediaRecord?.();
        if (blob.size === 0) {
          setErrorMsg(tb.errors.tooShort);
          return;
        }
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        setAudioBlob(blob);
        setAudioPreviewUrl(URL.createObjectURL(blob));
      };
      rec.start(250);
      setAudioSec(0);
      setIsRecordingAudio(true);
      audioTimerRef.current = window.setInterval(() => {
        setAudioSec((s) => {
          if (s >= 89) {
            audioRecorderRef.current?.stop();
            setIsRecordingAudio(false);
            clearInterval(audioTimerRef.current);
            audioTimerRef.current = null;
            return 90;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      stopAudioMeter();
      onAfterMediaRecord?.();
      setErrorMsg('Could not access microphone. Please allow permission or use Upload Audio.');
    }
  };

  const stopAudioRecording = () => {
    if (audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
      audioRecorderRef.current.stop();
    }
    setIsRecordingAudio(false);
    if (audioTimerRef.current !== null) {
      clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }
  };

  const handleAudioFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) {
      setErrorMsg('Please select an audio file smaller than 40 MB.');
      return;
    }
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioBlob(file);
    setAudioPreviewUrl(URL.createObjectURL(file));
    setAudioSec(0);
    setErrorMsg('');
    e.target.value = '';
  };

  // --- Video Recording ---
  const openCameraAndRecord = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Live camera recording is unavailable here. Tap Upload Video to record or attach a clip.');
      return;
    }
    try {
      onBeforeMediaRecord?.();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 540 } },
        audio: true,
      });
      videoStreamRef.current = stream;
      setCameraReady(true);
      videoChunksRef.current = [];

      const mimeType = pickSupportedMime('video');
      const rec = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 900_000,
      });
      videoRecorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data?.size > 0) videoChunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(videoChunksRef.current, { type: rec.mimeType || mimeType || 'video/webm' });
        stream.getTracks().forEach((tr) => tr.stop());
        setCameraReady(false);
        onAfterMediaRecord?.();
        if (blob.size === 0) {
          setErrorMsg(tb.errors.tooShort);
          return;
        }
        if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
        setVideoBlob(blob);
        setVideoPreviewUrl(URL.createObjectURL(blob));
      };
      rec.start(250);
      setVideoSec(0);
      setIsRecordingVideo(true);
      videoTimerRef.current = window.setInterval(() => {
        setVideoSec((s) => {
          if (s >= 89) {
            videoRecorderRef.current?.stop();
            setIsRecordingVideo(false);
            clearInterval(videoTimerRef.current);
            videoTimerRef.current = null;
            return 90;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      onAfterMediaRecord?.();
      setErrorMsg('Could not access camera. Please allow permission or use Upload Video.');
    }
  };

  const stopVideoRecording = () => {
    if (videoRecorderRef.current && videoRecorderRef.current.state !== 'inactive') {
      videoRecorderRef.current.stop();
    }
    setIsRecordingVideo(false);
    if (videoTimerRef.current !== null) {
      clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    }
  };

  const handleVideoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) {
      setErrorMsg('Please select a video smaller than 40 MB.');
      return;
    }
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoBlob(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setVideoSec(0);
    setErrorMsg('');
    e.target.value = '';
  };

  // --- Submit Blessing (IndexedDB Wall + Google Drive + Local Host Vault) ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = author.trim() || 'Guest';
    if (tab === 'text' && !message.trim()) {
      setErrorMsg(tb.errors.emptyText);
      return;
    }
    if (tab === 'audio' && !audioBlob) {
      setErrorMsg(tb.errors.missingMedia('audio'));
      return;
    }
    if (tab === 'video' && !videoBlob) {
      setErrorMsg(tb.errors.missingMedia('video'));
      return;
    }

    const activeBlob = tab === 'audio' ? audioBlob : tab === 'video' ? videoBlob : null;
    const activeSec = tab === 'audio' ? audioSec : tab === 'video' ? videoSec : null;

    const entry = {
      id: `blessing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: tab,
      author: cleanName,
      relation: relation.trim() || extraCopy.defaultRelation,
      message: message.trim() || undefined,
      mediaBlob: activeBlob || undefined,
      mediaMime: activeBlob?.type || undefined,
      durationSec: activeSec || undefined,
      createdAt: Date.now(),
    };

    setSubmitting(true);
    try {
      // 1. Persist locally on the Blessings Wall immediately
      await saveBlessing(entry);
      setBlessings((prev) => [entry, ...prev]);

      // 2. Upload via f:\trial 2's existing Google Drive + Local Host Vault pipeline
      let syncNote = '';
      try {
        const res = await submitBlessing({
          guestCode: guest?.code || 'guest',
          guestName: cleanName,
          type: tab,
          message: message.trim(),
          mediaBlob: activeBlob,
          durationSec: activeSec,
        });
        syncNote =
          res.target === 'google-drive'
            ? ' · Saved to Google Drive'
            : ' · Saved to Host Vault';
      } catch {
        syncNote = ' · Saved on wall (upload pending)';
      }

      setMessage('');
      setAudioBlob(null);
      setVideoBlob(null);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      setAudioPreviewUrl('');
      setVideoPreviewUrl('');
      setAudioSec(0);
      setVideoSec(0);
      showNotice(`${tb.successHeading}${syncNote}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    await deleteBlessing(id);
    setBlessings((prev) => prev.filter((b) => b.id !== id));
  };

  const recordingAny = isRecordingAudio || isRecordingVideo;

  return (
    <section
      id="blessings"
      className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20 scroll-mt-24"
    >
      {/* External Section Heading (matches f:\trial BlessingsWall structure) */}
      <div className="mb-10 text-center">
        <p className="font-sanskrit text-sm text-[#9e7322]">
          {extraCopy.eyebrow}
        </p>
        <h2
          className={`gold-shimmer-text mt-2 ${
            lang === 'en'
              ? 'font-display text-3xl sm:text-5xl tracking-[0.06em] px-4 py-1'
              : 'font-display text-3xl sm:text-5xl font-semibold'
          }`}
        >
          {tb.heading}
        </h2>
        <p className="mx-auto mt-1 max-w-xl text-sm leading-relaxed text-[#694348] sm:text-base">
          {tb.subheading}
        </p>
        <GoldDivider className="mt-4" />
      </div>

      {/* Composer Pavilion (max-w-3xl) */}
      <ScrollStage3D depth="gentle" disabled={recordingAny}>
        <GlowCard
          tiltStrength={recordingAny ? 0 : 1.4}
          glowColor="rgba(244, 216, 138, 0.85)"
          glowSecondary="rgba(122, 22, 42, 0.45)"
          borderTint="rgba(200, 155, 60, 0.25)"
          ambientGlow="rgba(200, 155, 60, 0.28)"
          className="relative mx-auto max-w-3xl overflow-hidden rounded-[30px] border border-[#c89b3c]/70 bg-[#fffdf8] bg-card-silk royal-card-shadow"
        >
          <div className="relative p-6 sm:p-9">
          <div className="pointer-events-none absolute inset-2.5 rounded-[22px] border border-[#c89b3c]/35" />
          <CornerOrnament className="pointer-events-none absolute top-3 left-3 h-6 w-6 text-[#c89b3c] sm:top-3.5 sm:left-3.5 sm:h-8 sm:w-8" />
          <CornerOrnament className="pointer-events-none absolute top-3 right-3 h-6 w-6 text-[#c89b3c] sm:top-3.5 sm:right-3.5 sm:h-8 sm:w-8" flipX />
          <CornerOrnament className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 text-[#c89b3c] sm:bottom-3.5 sm:left-3.5 sm:h-8 sm:w-8" flipY />
          <CornerOrnament className="pointer-events-none absolute bottom-3 right-3 h-6 w-6 text-[#c89b3c] sm:bottom-3.5 sm:right-3.5 sm:h-8 sm:w-8" flipX flipY />

          <div className="relative z-10 min-w-0">
            {/* 3 Rounded-Full Mode Tabs: Written Note | Voice Note | Video Wish */}
            <div
              role="tablist"
              aria-label="Choose blessing format"
              className="mb-7 grid grid-cols-3 gap-1 sm:gap-1.5 rounded-full border border-[#c89b3c]/55 bg-[#faf2e2] p-1.5 shadow-inner"
            >
              {[
                { id: 'text', label: tb.tabs.text, icon: Feather },
                { id: 'audio', label: tb.tabs.audio, icon: Mic },
                { id: 'video', label: tb.tabs.video, icon: Video },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={recordingAny}
                    onClick={() => {
                      setTab(item.id);
                      setErrorMsg('');
                    }}
                    className={`relative min-w-0 cursor-pointer flex items-center justify-center gap-1 sm:gap-2 rounded-full px-1.5 sm:px-3 py-2.5 text-[9px] min-[390px]:text-[10px] sm:text-xs font-semibold uppercase tracking-[0.03em] sm:tracking-[0.08em] transition disabled:opacity-60 ${
                      active ? 'text-[#faf2e2]' : 'text-[#5c1020] hover:bg-white/60'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="blessingModePill"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] shadow-sm"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                    <span className="relative z-10 truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
              {/* 2-Column Author Name + Relation / Family */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                    {tb.fromLabel}
                  </span>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder={tb.fromPlaceholder}
                    className="w-full min-w-0 max-w-full rounded-xl border border-[#c89b3c]/65 bg-[#fffdf8] px-4 py-3 text-base text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none focus:ring-2 focus:ring-[#c89b3c] sm:text-sm"
                  />
                </label>
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                    {extraCopy.relationLabel}
                  </span>
                  <input
                    type="text"
                    value={relation}
                    onChange={(e) => setRelation(e.target.value)}
                    placeholder={extraCopy.relationPh}
                    className="w-full min-w-0 max-w-full rounded-xl border border-[#c89b3c]/65 bg-[#fffdf8] px-4 py-3 text-base text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none focus:ring-2 focus:ring-[#c89b3c] sm:text-sm"
                  />
                </label>
              </div>

              <AnimatePresence mode="wait">
                {tab === 'text' && (
                  <motion.div
                    key="tab-text"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                        {tb.textLabel}
                      </span>
                      <textarea
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={tb.textPlaceholder}
                        className="w-full resize-none rounded-2xl border border-[#c89b3c]/65 bg-[#fffdf8] px-4 py-3 text-base leading-relaxed text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none focus:ring-2 focus:ring-[#c89b3c] sm:text-sm"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {tb.quickPresets.map((preset, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setMessage(preset)}
                          className="cursor-pointer max-w-full whitespace-normal break-words rounded-full border border-[#c89b3c]/55 bg-[#faf2e2] px-3 py-1.5 text-left text-xs font-medium text-[#5c1020] transition hover:bg-[#5c1020] hover:text-[#faf2e2]"
                        >
                          + {preset.slice(0, 44)}…
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {tab === 'audio' && (
                  <motion.div
                    key="tab-audio"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4 rounded-2xl border border-[#c89b3c]/55 bg-[#faf2e2]/85 p-5 text-center"
                  >
                    {!audioPreviewUrl ? (
                      <>
                        <div
                          aria-hidden="true"
                          className="mx-auto flex h-14 max-w-xs items-end justify-center gap-1.5 rounded-xl border border-[#c89b3c]/55 bg-[#32060f] px-4 py-3"
                        >
                          {audioLevels.map((lvl, i) => (
                            <span
                              key={i}
                              className="w-2 rounded-full bg-gradient-to-t from-[#c89b3c] to-[#fff3c4] transition-all duration-100"
                              style={{ height: `${isRecordingAudio ? lvl : 16}%` }}
                            />
                          ))}
                        </div>
                        <p className="tabular-nums text-xs font-semibold uppercase tracking-[0.18em] text-[#5c1020]">
                          {isRecordingAudio
                            ? `${tb.recordingLabel} · ${formatDuration(audioSec)}`
                            : tb.readyToRecord}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          {!isRecordingAudio ? (
                            <button
                              type="button"
                              onClick={startAudioRecording}
                              className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#c89b3c] bg-gradient-to-r from-[#5c1020] to-[#7a162a] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#faf2e2] shadow-sm transition hover:brightness-110"
                            >
                              <Mic className="h-3.5 w-3.5 text-[#f4d88a]" />
                              <span>{tb.startVoiceBtn}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={stopAudioRecording}
                              className="cursor-pointer inline-flex items-center gap-2 rounded-full bg-rose-700 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-sm animate-pulse"
                            >
                              <Square className="h-3.5 w-3.5 fill-current" />
                              <span>
                                {tb.stopBtn} ({formatDuration(audioSec)})
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => audioFileInputRef.current?.click()}
                            className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#c89b3c]/70 bg-[#fffdf8] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#4a0d18] transition hover:bg-[#faf2e2]"
                          >
                            <Upload className="h-3.5 w-3.5 text-[#9e7322]" />
                            <span>{tb.uploadAudioBtn}</span>
                          </button>
                          <input
                            ref={audioFileInputRef}
                            type="file"
                            accept="audio/*"
                            onChange={handleAudioFileUpload}
                            className="hidden"
                          />
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <audio controls src={audioPreviewUrl} className="mx-auto w-full max-w-md" />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(audioPreviewUrl);
                            setAudioPreviewUrl('');
                            setAudioBlob(null);
                          }}
                          className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#7a162a] hover:underline"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{tb.rerecordVoiceBtn}</span>
                        </button>
                      </div>
                    )}
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={tb.optionalNotePlaceholder}
                      className="w-full rounded-xl border border-[#c89b3c]/55 bg-[#fffdf8] px-4 py-2.5 text-sm text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none"
                    />
                  </motion.div>
                )}

                {tab === 'video' && (
                  <motion.div
                    key="tab-video"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4 rounded-2xl border border-[#c89b3c]/55 bg-[#faf2e2]/85 p-5 text-center"
                  >
                    {videoPreviewUrl ? (
                      <div className="space-y-3">
                        <video
                          src={videoPreviewUrl}
                          controls
                          playsInline
                          className="mx-auto max-h-64 w-full rounded-xl bg-[#1f0409] object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(videoPreviewUrl);
                            setVideoPreviewUrl('');
                            setVideoBlob(null);
                          }}
                          className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#7a162a] hover:underline"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{tb.reshootVideoBtn}</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <div
                          className={`relative mx-auto overflow-hidden rounded-xl border-2 border-[#c89b3c] bg-[#1f0409] ${
                            cameraReady ? 'aspect-[4/3] max-w-md' : 'py-8'
                          }`}
                        >
                          {cameraReady ? (
                            <>
                              <video
                                ref={liveVideoRef}
                                muted
                                playsInline
                                className="h-full w-full scale-x-[-1] object-cover"
                              />
                              <span className="tabular-nums absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-rose-700/90 px-2.5 py-1 text-[10px] font-bold text-white shadow">
                                <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                                REC {formatDuration(videoSec)}
                              </span>
                            </>
                          ) : (
                            <p className="px-4 text-xs sm:text-sm text-[#faf2e2]/85">
                              {tb.cameraPrompt}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-3">
                          {!isRecordingVideo ? (
                            <button
                              type="button"
                              onClick={openCameraAndRecord}
                              className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#c89b3c] bg-gradient-to-r from-[#5c1020] to-[#7a162a] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#faf2e2] shadow-sm transition hover:brightness-110"
                            >
                              <Video className="h-3.5 w-3.5 text-[#f4d88a]" />
                              <span>{tb.startVideoBtn}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={stopVideoRecording}
                              className="cursor-pointer inline-flex items-center gap-2 rounded-full bg-rose-700 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-sm"
                            >
                              <Square className="h-3.5 w-3.5 fill-current" />
                              <span>
                                {tb.stopVideoBtn} ({formatDuration(videoSec)})
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => videoFileInputRef.current?.click()}
                            className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#c89b3c]/70 bg-[#fffdf8] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#4a0d18] transition hover:bg-[#faf2e2]"
                          >
                            <Upload className="h-3.5 w-3.5 text-[#9e7322]" />
                            <span>{tb.uploadVideoBtn}</span>
                          </button>
                          <input
                            ref={videoFileInputRef}
                            type="file"
                            accept="video/*"
                            capture="user"
                            onChange={handleVideoFileUpload}
                            className="hidden"
                          />
                        </div>
                      </>
                    )}

                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={tb.optionalNotePlaceholder}
                      className="w-full rounded-xl border border-[#c89b3c]/55 bg-[#fffdf8] px-4 py-2.5 text-sm text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {errorMsg && (
                <p role="alert" className="text-center text-xs font-medium text-[#7a162a]">
                  {errorMsg}
                </p>
              )}
              {savedNotice && (
                <p className="flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-emerald-700">
                  <Check className="h-4 w-4" />
                  <span>{savedNotice}</span>
                </p>
              )}

              <div className="pt-2 text-center">
                <button
                  type="submit"
                  disabled={submitting || recordingAny}
                  className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#e8c97a]/75 bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#faf2e2] shadow-[0_12px_30px_rgba(92,16,32,0.3)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-65"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin text-[#f4d88a]" />}
                  <span>{submitting ? tb.submitLabels.saving : extraCopy.submitWallBtn}</span>
                </button>
                <p className="mt-2.5 text-[11px] text-[#694348]">
                  {GOOGLE_DRIVE_SCRIPT_URL ? extraCopy.driveConnected : extraCopy.localNote}
                </p>
              </div>
            </form>
          </div>
          </div>
        </GlowCard>
      </ScrollStage3D>

      {/* 3-Column Blessings Masonry Wall (matches f:\trial BlessingsWall structure!) */}
      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {blessings.map((entry) => (
          <BlessingCard
            key={entry.id}
            entry={entry}
            extraCopy={extraCopy}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </section>
  );
}

function BlessingCard({ entry, extraCopy, onDelete }) {
  const mediaUrl = useMemo(() => {
    if (!entry.mediaBlob) return null;
    return URL.createObjectURL(entry.mediaBlob);
  }, [entry.mediaBlob]);

  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  const audioRef = useRef(null);
  const [playingAudio, setPlayingAudio] = useState(false);

  const toggleAudio = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.play().catch(() => {});
      setPlayingAudio(true);
    } else {
      a.pause();
      setPlayingAudio(false);
    }
  };

  const cardPalette =
    entry.type === 'audio'
      ? {
          glow: 'rgba(217, 119, 6, 0.72)',
          sec: 'rgba(244, 216, 138, 0.48)',
          ambient: 'rgba(217, 148, 42, 0.2)',
          tint: 'rgba(244, 216, 138, 0.22)',
        }
      : entry.type === 'video'
        ? {
            glow: 'rgba(154, 27, 50, 0.68)',
            sec: 'rgba(244, 216, 138, 0.48)',
            ambient: 'rgba(122, 22, 42, 0.24)',
            tint: 'rgba(200, 155, 60, 0.2)',
          }
        : {
            glow: 'rgba(200, 155, 60, 0.76)',
            sec: 'rgba(122, 22, 42, 0.34)',
            ambient: 'rgba(200, 155, 60, 0.22)',
            tint: 'rgba(244, 216, 138, 0.24)',
          };

  return (
    <GlowCard
      tiltStrength={3}
      glowColor={cardPalette.glow}
      glowSecondary={cardPalette.sec}
      borderTint={cardPalette.tint}
      ambientGlow={cardPalette.ambient}
      className="flex h-full flex-col justify-between overflow-hidden rounded-[24px] border border-[#c89b3c]/60 bg-[#fffdf8] bg-card-silk p-6 royal-card-shadow"
    >
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c89b3c]/50 bg-[#faf2e2] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
            {entry.type === 'audio' ? (
              <Mic className="h-3 w-3 text-[#9e7322]" />
            ) : entry.type === 'video' ? (
              <Video className="h-3 w-3 text-[#7a162a]" />
            ) : (
              <Feather className="h-3 w-3 text-[#9e7322]" />
            )}
            <span>
              {entry.type === 'audio'
                ? extraCopy.badgeAudio
                : entry.type === 'video'
                  ? extraCopy.badgeVideo
                  : extraCopy.badgeText}
            </span>
          </span>

          {!entry.isFeatured && (
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label="Remove blessing"
              className="cursor-pointer text-[#694348]/50 transition hover:text-[#7a162a]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {entry.type === 'audio' && mediaUrl && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#c89b3c]/50 bg-[#32060f] p-3">
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={playingAudio ? 'Pause voice blessing' : 'Play voice blessing'}
              className="cursor-pointer flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f4d88a] to-[#c89b3c] text-[#2b1116] transition hover:brightness-110"
            >
              {playingAudio ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
            <div className="flex flex-1 items-center gap-1">
              {Array.from({ length: 16 }).map((_, i) => (
                <span
                  key={i}
                  className={`block w-1 rounded-full bg-[#f4d88a]/85 transition-all ${
                    playingAudio ? 'h-5 animate-pulse' : 'h-2 opacity-55'
                  }`}
                  style={{ animationDelay: `${(i % 5) * 0.12}s` }}
                />
              ))}
            </div>
            {entry.durationSec ? (
              <span className="tabular-nums text-[10px] text-[#f4d88a]">
                {formatDuration(entry.durationSec)}
              </span>
            ) : null}
            <audio
              ref={audioRef}
              src={mediaUrl}
              onEnded={() => setPlayingAudio(false)}
              className="hidden"
            />
          </div>
        )}

        {entry.type === 'video' && mediaUrl && (
          <video
            src={mediaUrl}
            controls
            playsInline
            className="mb-4 aspect-video w-full rounded-2xl bg-[#1f0409] object-cover"
          />
        )}

        {entry.message && (
          <p className="font-serif-royal text-lg italic leading-relaxed text-[#321016]">
            “{entry.message}”
          </p>
        )}
      </div>

      <div className="mt-5 border-t border-[#c89b3c]/30 pt-3.5">
        <p className="font-serif-royal text-lg font-bold leading-snug text-[#4a0d18] whitespace-pre-line">
          {entry.author}
        </p>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#9e7322]">
          {entry.relation}
        </p>
      </div>
    </GlowCard>
  );
}
