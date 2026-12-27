import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, MessageCircle, Minus, Phone, Plus, RotateCcw } from 'lucide-react';
import { getAllowedDates, getRelativeDayLabel } from '../data/events';
import { useLanguage } from '../context/LanguageContext';
import GlowCard from './GlowCard';
import ScrollStage3D from './ScrollStage3D';
import { CornerOrnament, GoldDivider } from './MandalaDecor';

const STORAGE_KEY = 'pooja-mayank-rsvp-v1';
const RSVP_PHONE_RAW = '+917043611905';
const RSVP_PHONE_DISPLAY = '+91 7043611905';

function buildRsvpWhatsAppUrl(record) {
  const lines = [
    `Namaste Dhrumil! RSVP for Pooja & Mayank's Shubh Vivah:`,
    `• Name / Family: ${record.guestName}`,
    record.phone ? `• Phone: ${record.phone}` : null,
    `• Attendance: ${record.attending ? 'Joyfully Attending' : 'Unable to attend, sending heartfelt blessings'}`,
    record.attending ? `• Guests: ${record.guestsCount}` : null,
    record.attending && record.selectedEvents.length
      ? `• Events: ${record.selectedEvents.join(', ')}`
      : null,
    record.attending ? `• Dining Preference: ${record.dietary}` : null,
    record.note ? `• Note: ${record.note}` : null,
  ].filter(Boolean);
  return `https://wa.me/917043611905?text=${encodeURIComponent(lines.join('\n'))}`;
}

export default function RsvpSection({ guest }) {
  const { lang, t } = useLanguage();
  const allowedDates = useMemo(() => getAllowedDates(guest), [guest]);
  const allowedDateSet = useMemo(() => new Set(allowedDates), [allowedDates]);
  const isSingleDay = allowedDates.length === 1;

  const copy = useMemo(
    () =>
      lang === 'gu'
        ? {
            eyebrow: '॥ સ્નેહભરી સંમતિ ॥',
            title: 'આપની ઉપસ્થિતિ જણાવો (RSVP)',
            subtitle: isSingleDay
              ? 'કૃપા કરીને આપની ઉપસ્થિતિની પુષ્ટિ કરો.'
              : 'કૃપા કરીને અમને જણાવો કે આપ કયા પ્રસંગોમાં પધારી શકશો.',
            attending: 'સહર્ષ ઉપસ્થિત રહીશું',
            declining: 'આશીર્વાદ પાઠવીએ છીએ',
            nameLabel: 'આપનું નામ / પરિવાર',
            namePlaceholder: 'દા.ત., શ્રી રાજેશભાઈ પટેલ પરિવાર',
            phoneLabel: 'ફોન નંબર (વૈકલ્પિક)',
            selectEvents: isSingleDay ? 'શુભ પ્રસંગ' : 'આપ કયા પ્રસંગોમાં પધારશો?',
            dayOptions: [
              { date: 13, suffix: '૧૩ ફેબ્રુ (મહેંદી અને વિવાહ ખેલ)' },
              { date: 14, suffix: '૧૪ ફેબ્રુ (મંગળ પ્રસંગ અને હલ્દી)' },
              { date: 15, suffix: '૧૫ ફેબ્રુ (શુભ વિવાહ · હસ્તમેળાપ)' },
              { date: 17, suffix: '૧૭ ફેબ્રુ (રિસેપ્શન · ગાંધીનગર)' },
            ],
            guestsCount: 'મહેમાનોની સંખ્યા',
            dietaryLabel: 'ભોજન પસંદગી',
            dietOptions: ['શુદ્ધ શાકાહારી', 'જૈન ભોજન', 'સ્વામિનારાયણ ભોજન', 'કોઈ ખાસ પસંદગી નથી'],
            noteLabel: 'ખાસ નોંધ / શુભેચ્છા (વૈકલ્પિક)',
            notePlaceholder: 'આગમનનો સમય, ખાસ વિનંતી કે શુભેચ્છાઓ...',
            errName: 'કૃપા કરીને આપનું નામ અથવા પરિવારનું નામ લખો.',
            errEvents: 'કૃપા કરીને ઓછામાં ઓછો એક પ્રસંગ પસંદ કરો.',
            sendWhatsApp: 'WhatsApp પર RSVP મોકલો',
            passConfirmed: 'RSVP નોંધાઈ ગયું છે',
            passAttendingMsg: 'અમે આપનું સ્વાગત કરવા આતુર છીએ. કુલ મહેમાન:',
            passDeclineMsg: 'આપની શુભેચ્છાઓ અને આશીર્વાદ બદલ હૃદયપૂર્વક આભાર.',
            sendAgainWhatsApp: 'WhatsApp પર ફરી મોકલો:',
            editBtn: 'RSVP સુધારો',
            hostName: 'ધ્રુમિલ સોમાની',
          }
        : lang === 'hi'
          ? {
              eyebrow: '॥ सादर उत्तर ॥',
              title: 'अपनी उपस्थिति की पुष्टि करें (RSVP)',
              subtitle: isSingleDay
                ? 'कृपया अपनी उपस्थिति की पुष्टि करें।'
                : 'कृपया बताएँ कि आप व आपका परिवार किन समारोहों में पधार रहे हैं।',
              attending: 'सहर्ष उपस्थित रहेंगे',
              declining: 'आशीर्वाद भेज रहे हैं',
              nameLabel: 'आपका नाम / परिवार',
              namePlaceholder: 'जैसे, श्री राजेश पटेल परिवार',
              phoneLabel: 'फ़ोन नंबर (वैकल्पिक)',
              selectEvents: isSingleDay ? 'शुभ समारोह' : 'आप किन समारोहों में शामिल होंगे?',
              dayOptions: [
                { date: 13, suffix: '१३ फ़रवरी (मेहंदी व विवाह खेल)' },
                { date: 14, suffix: '१४ फ़रवरी (मांगलिक प्रसंग व हल्दी)' },
                { date: 15, suffix: '१५ फ़रवरी (शुभ विवाह · हस्त मिलाप)' },
                { date: 17, suffix: '१७ फ़रवरी (रिसेप्शन · गांधीनगर)' },
              ],
              guestsCount: 'मेहमानों की संख्या',
              dietaryLabel: 'भोजन प्राथमिकता',
              dietOptions: ['शुद्ध शाकाहारी', 'जैन भोजन', 'स्वामीनारायण भोजन', 'कोई विशेष नहीं'],
              noteLabel: 'विशेष संदेश / शुभकामनाएँ (वैकल्पिक)',
              notePlaceholder: 'आगमन समय, विशेष अनुरोध या शुभकामनाएँ...',
              errName: 'कृपया अपना नाम या परिवार का नाम दर्ज करें।',
              errEvents: 'कृपया कम से कम एक समारोह चुनें।',
              sendWhatsApp: 'WhatsApp पर RSVP भेजें',
              passConfirmed: 'RSVP दर्ज हो गया',
              passAttendingMsg: 'आपके स्वागत की प्रतीक्षा रहेगी। कुल मेहमान:',
              passDeclineMsg: 'आपकी शुभकामनाओं व आशीर्वाद के लिए हृदय से धन्यवाद।',
              sendAgainWhatsApp: 'WhatsApp पर पुनः भेजें:',
              editBtn: 'RSVP बदलें',
              hostName: 'ध्रुमिल सोमानी',
            }
          : {
              eyebrow: 'Kindly Respond',
              title: 'RSVP Your Presence',
              subtitle: isSingleDay
                ? 'Please confirm your presence for the celebration.'
                : 'Please confirm which celebrations you and your family will be gracing.',
              attending: 'Joyfully Attending',
              declining: 'Sending Blessings',
              nameLabel: 'Your Name / Family',
              namePlaceholder: 'e.g., The Sharma Family',
              phoneLabel: 'Phone Number (Optional)',
              selectEvents: isSingleDay ? 'Celebration' : 'Which celebrations will you attend?',
              dayOptions: [
                { date: 13, suffix: '13 Feb (Mehendi & Vivah Khel)' },
                { date: 14, suffix: '14 Feb (Sacred Rituals & Haldi)' },
                { date: 15, suffix: '15 Feb (Shubh Vivah · Hast Melap)' },
                { date: 17, suffix: '17 Feb (Reception · Gandhinagar)' },
              ],
              guestsCount: 'Number of Guests',
              dietaryLabel: 'Dining Preference',
              dietOptions: ['Pure Vegetarian', 'Jain Vegetarian', 'Swaminarayan', 'No Preference'],
              noteLabel: 'Arrival Note / Wishes (Optional)',
              notePlaceholder: 'Share arrival details, dietary notes, or warm wishes...',
              errName: 'Please enter your name or family name.',
              errEvents: 'Please select at least one celebration day.',
              sendWhatsApp: 'Send RSVP on WhatsApp',
              passConfirmed: 'RSVP Confirmed',
              passAttendingMsg: 'We eagerly look forward to welcoming your party of',
              passDeclineMsg: 'Thank you warmly for sending your love and blessings.',
              sendAgainWhatsApp: 'Send Again to',
              editBtn: 'Edit RSVP',
              hostName: t.rsvp.contactName,
            },
    [lang, t.rsvp.contactName],
  );

  const visibleDayLabels = useMemo(
    () =>
      copy.dayOptions
        .filter((opt) => allowedDateSet.has(opt.date))
        .map((opt) =>
          isSingleDay
            ? opt.suffix
            : `${getRelativeDayLabel(opt.date, allowedDates, lang)} · ${opt.suffix}`,
        ),
    [copy.dayOptions, allowedDateSet, allowedDates, isSingleDay, lang],
  );

  // Scope saved RSVP per guest code so switching codes never leaks uninvited dates
  const scopedStorageKey = `${STORAGE_KEY}-${guest?.code || 'guest'}`;

  const [saved, setSaved] = useState(() => {
    try {
      const raw = localStorage.getItem(scopedStorageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(scopedStorageKey);
      setSaved(raw ? JSON.parse(raw) : null);
    } catch {
      setSaved(null);
    }
  }, [scopedStorageKey]);

  const [guestName, setGuestName] = useState(
    guest && !guest.isGeneral && guest.names ? guest.names : '',
  );
  const [phone, setPhone] = useState('');
  const [attending, setAttending] = useState(true);
  const [guestsCount, setGuestsCount] = useState(1);
  const [selectedEvents, setSelectedEvents] = useState(visibleDayLabels);
  const [dietary, setDietary] = useState(copy.dietOptions[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);

  // Sync default selected day labels & dietary option when user switches language or guest code
  useEffect(() => {
    setSelectedEvents(visibleDayLabels);
    setDietary((prev) => (copy.dietOptions.includes(prev) ? prev : copy.dietOptions[0]));
  }, [visibleDayLabels, copy.dietOptions]);

  // Sync prefilled guest name once guest resolves
  useEffect(() => {
    if (guest && !guest.isGeneral && guest.names && !guestName) {
      setGuestName(guest.names);
    }
  }, [guest]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleEvent = (label) => {
    setSelectedEvents((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!guestName.trim()) {
      setError(copy.errName);
      return;
    }
    if (attending && selectedEvents.length === 0) {
      setError(copy.errEvents);
      return;
    }
    setError(null);
    const record = {
      guestName: guestName.trim(),
      phone: phone.trim(),
      attending,
      guestsCount,
      selectedEvents: attending ? selectedEvents : [],
      dietary,
      note: note.trim(),
    };
    try {
      localStorage.setItem(scopedStorageKey, JSON.stringify(record));
    } catch {
      // Ignore quota
    }
    setSaved(record);
    window.open(buildRsvpWhatsAppUrl(record), '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      id="rsvp"
      className="relative z-10 mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16 scroll-mt-24"
    >
      <div className="mb-8 text-center">
        <p className="font-sanskrit text-sm text-[#9e7322]">
          {copy.eyebrow}
        </p>
        <h2
          className={`gold-shimmer-text mt-2 ${
            lang === 'en'
              ? 'font-display text-3xl sm:text-5xl tracking-[0.06em] px-4 py-1'
              : 'font-display text-3xl sm:text-4xl font-semibold'
          }`}
        >
          {copy.title}
        </h2>
        <p className="mx-auto mt-1 max-w-lg text-sm leading-relaxed text-[#694348] sm:text-base">
          {copy.subtitle}
        </p>
        <GoldDivider className="mt-4" />
      </div>

      <ScrollStage3D depth="gentle">
        <GlowCard
          tiltStrength={1.6}
          glowColor="rgba(244, 216, 138, 0.85)"
          glowSecondary="rgba(122, 22, 42, 0.45)"
          borderTint="rgba(200, 155, 60, 0.25)"
          ambientGlow="rgba(122, 22, 42, 0.26)"
          className="relative overflow-hidden rounded-[30px] border border-[#c89b3c]/70 bg-[#fffdf8] bg-card-silk royal-card-shadow"
        >
          <div className="relative p-6 sm:p-9">
          <div className="pointer-events-none absolute inset-2.5 rounded-[22px] border border-[#c89b3c]/35" />
          <CornerOrnament className="pointer-events-none absolute top-3 left-3 h-6 w-6 text-[#c89b3c] sm:top-3.5 sm:left-3.5 sm:h-8 sm:w-8" />
          <CornerOrnament className="pointer-events-none absolute top-3 right-3 h-6 w-6 text-[#c89b3c] sm:top-3.5 sm:right-3.5 sm:h-8 sm:w-8" flipX />
          <CornerOrnament className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 text-[#c89b3c] sm:bottom-3.5 sm:left-3.5 sm:h-8 sm:w-8" flipY />
          <CornerOrnament className="pointer-events-none absolute bottom-3 right-3 h-6 w-6 text-[#c89b3c] sm:bottom-3.5 sm:right-3.5 sm:h-8 sm:w-8" flipX flipY />

          <div className="relative z-10 min-w-0">
            {saved ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative rounded-[22px] border border-[#c89b3c]/55 bg-[#faf2e2] p-7 text-center sm:p-9"
              >
                <div className="pointer-events-none absolute inset-3 rounded-[16px] border border-[#c89b3c]/35" />
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#5c1020] to-[#7a162a] text-[#f4d88a] shadow-md border border-[#c89b3c]">
                  <Check className="h-5 w-5" />
                </div>
                <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#9e7322]">
                  {copy.passConfirmed}
                </p>
                <h3 className="font-serif-royal mt-1.5 text-3xl font-bold text-[#4a0d18]">
                  {saved.guestName}
                </h3>
                <p className="mt-2 text-sm text-[#4a252a]">
                  {saved.attending
                    ? `${copy.passAttendingMsg} ${saved.guestsCount} (${saved.dietary}).`
                    : copy.passDeclineMsg}
                </p>

                {saved.attending && saved.selectedEvents?.length > 0 && (
                  <div className="mx-auto mt-5 flex max-w-lg flex-wrap justify-center gap-2">
                    {saved.selectedEvents.map((ev) => (
                      <span
                        key={ev}
                        className="rounded-full border border-[#c89b3c]/55 bg-[#fffdf8] px-3 py-1 text-[11px] font-semibold text-[#5c1020]"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>
                )}

                <div className="relative z-10 mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                  <a
                    href={buildRsvpWhatsAppUrl(saved)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full border border-[#c89b3c] bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#faf2e2] shadow-md transition hover:brightness-110"
                  >
                    <MessageCircle className="h-4 w-4 text-[#f4d88a]" />
                    <span>
                      {copy.sendAgainWhatsApp} {copy.hostName}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSaved(null)}
                    className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full border border-[#c89b3c]/70 bg-[#fffdf8] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#5c1020] transition hover:bg-[#faf2e2]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#9e7322]" />
                    <span>{copy.editBtn}</span>
                  </button>
                </div>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="min-w-0 space-y-6">
                {/* Attending Pill Toggle */}
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2 rounded-full border border-[#c89b3c]/55 bg-[#faf2e2] p-1.5 shadow-inner">
                  {[
                    { val: true, label: copy.attending },
                    { val: false, label: copy.declining },
                  ].map((opt) => {
                    const active = attending === opt.val;
                    return (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setAttending(opt.val)}
                        className={`relative min-w-0 cursor-pointer rounded-full px-2 min-[390px]:px-3 py-2.5 text-[9.5px] min-[390px]:text-[11px] sm:text-xs font-semibold uppercase tracking-[0.06em] min-[390px]:tracking-[0.1em] sm:tracking-[0.12em] leading-tight transition ${
                          active ? 'text-[#faf2e2]' : 'text-[#5c1020] hover:bg-white/60'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="rsvpAttendingPill"
                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            className="absolute inset-0 rounded-full bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 2-Column Name & Phone Inputs */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block min-w-0">
                    <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                      {copy.nameLabel}
                    </span>
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder={copy.namePlaceholder}
                      className="w-full min-w-0 max-w-full rounded-xl border border-[#c89b3c]/65 bg-[#fffdf8] px-4 py-3 text-base text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none focus:ring-2 focus:ring-[#c89b3c] sm:text-sm"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                      {copy.phoneLabel}
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 XXXXX XXXXX"
                      className="w-full min-w-0 max-w-full rounded-xl border border-[#c89b3c]/65 bg-[#fffdf8] px-4 py-3 text-base text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none focus:ring-2 focus:ring-[#c89b3c] sm:text-sm"
                    />
                  </label>
                </div>

                {attending && (
                  <>
                    {/* 2x2 Events Selector */}
                    <div>
                      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                        {copy.selectEvents}
                      </span>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {visibleDayLabels.map((label) => {
                          const checked = selectedEvents.includes(label);
                          return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => toggleEvent(label)}
                              className={`cursor-pointer flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-xs font-medium transition ${
                                checked
                                  ? 'border-[#7a162a]/60 bg-[#5c1020]/10 text-[#3d0813]'
                                  : 'border-[#c89b3c]/45 bg-[#fffdf8] text-[#694348] hover:border-[#c89b3c]'
                              }`}
                            >
                              <span>{label}</span>
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                  checked
                                    ? 'border-[#7a162a] bg-[#7a162a] text-[#f4d88a]'
                                    : 'border-[#c89b3c]/60 bg-white'
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" strokeWidth={2.6} />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2-Column Guest Count Stepper & Dining Preference */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="min-w-0">
                        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                          {copy.guestsCount}
                        </span>
                        <div className="flex items-center justify-between rounded-xl border border-[#c89b3c]/65 bg-[#faf2e2] px-3 py-2">
                          <button
                            type="button"
                            onClick={() => setGuestsCount((n) => Math.max(1, n - 1))}
                            aria-label="Decrease guests"
                            className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-full border border-[#c89b3c]/70 bg-[#fffdf8] text-[#4a0d18] transition hover:bg-[#5c1020] hover:text-[#faf2e2]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="tabular-nums font-serif-royal text-2xl font-bold text-[#4a0d18]">
                            {guestsCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => setGuestsCount((n) => Math.min(12, n + 1))}
                            aria-label="Increase guests"
                            className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-full border border-[#c89b3c]/70 bg-[#fffdf8] text-[#4a0d18] transition hover:bg-[#5c1020] hover:text-[#faf2e2]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <label className="block min-w-0">
                        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                          {copy.dietaryLabel}
                        </span>
                        <select
                          value={dietary}
                          onChange={(e) => setDietary(e.target.value)}
                          className="w-full min-w-0 max-w-full rounded-xl border border-[#c89b3c]/65 bg-[#fffdf8] px-4 py-3 text-base text-[#2b1116] focus:border-[#7a162a] focus:outline-none focus:ring-2 focus:ring-[#c89b3c] sm:text-sm"
                        >
                          {copy.dietOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </>
                )}

                {/* Note Textarea */}
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1020]">
                    {copy.noteLabel}
                  </span>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={copy.notePlaceholder}
                    className="w-full resize-none rounded-xl border border-[#c89b3c]/65 bg-[#fffdf8] px-4 py-3 text-base text-[#2b1116] placeholder:text-[#9e7e7a] focus:border-[#7a162a] focus:outline-none focus:ring-2 focus:ring-[#c89b3c] sm:text-sm"
                  />
                </label>

                {error && (
                  <p role="alert" className="text-center text-xs font-medium text-[#7a162a]">
                    {error}
                  </p>
                )}

                <div className="flex flex-col items-center justify-between gap-4 border-t border-[#c89b3c]/35 pt-6 sm:flex-row">
                  <a
                    href={`tel:${RSVP_PHONE_RAW}`}
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#5c1020] transition hover:text-[#9e7322]"
                  >
                    <Phone className="h-4 w-4 text-[#9e7322]" />
                    <span>
                      RSVP: {copy.hostName}, {RSVP_PHONE_DISPLAY}
                    </span>
                  </a>
                  <button
                    type="submit"
                    className="cursor-pointer inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#e8c97a]/75 bg-gradient-to-r from-[#5c1020] via-[#7a162a] to-[#5c1020] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#faf2e2] shadow-[0_12px_30px_rgba(92,16,32,0.3)] transition hover:-translate-y-0.5 hover:brightness-110 sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4 text-[#f4d88a]" />
                    <span>{copy.sendWhatsApp}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
          </div>
        </GlowCard>
      </ScrollStage3D>
    </section>
  );
}
