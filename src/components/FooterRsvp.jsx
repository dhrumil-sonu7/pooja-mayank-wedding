import React from 'react';
import { ArrowUp, Phone } from 'lucide-react';
import { formatInvitedCities, formatInvitedDates, getAllowedDates } from '../data/events';
import { useLanguage } from '../context/LanguageContext';
import CraftedByCredit from './CraftedByCredit';
import GlowCard from './GlowCard';
import ScrollStage3D from './ScrollStage3D';
import { CornerOrnament, FloralToran, GoldDivider } from './MandalaDecor';

export default function FooterRsvp({ guest }) {
  const { lang, t } = useLanguage();
  const tr = t.rsvp;
  const allowedDates = React.useMemo(() => getAllowedDates(guest), [guest]);
  const footerDateCity = React.useMemo(
    () =>
      `${formatInvitedDates(allowedDates, lang)} · ${formatInvitedCities(allowedDates, lang, false)}`,
    [allowedDates, lang],
  );

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="footer" className="relative z-10 pt-2 pb-16 sm:pb-20 px-4">
      <div className="mx-auto max-w-4xl">
        <ScrollStage3D depth="gentle">
          <GlowCard
            tiltStrength={1.6}
            sheen
            glowColor="rgba(244, 216, 138, 0.85)"
            glowSecondary="rgba(122, 22, 42, 0.55)"
            borderTint="rgba(244, 216, 138, 0.22)"
            ambientGlow="rgba(200, 155, 60, 0.36)"
            className="relative rounded-[30px] bg-gradient-to-b from-[#550F1E] via-[#3F0914] to-[#29040C] text-center text-[#FAF4E8] shadow-[0_28px_75px_rgba(46,7,15,0.45)] border border-[#C89B3C]/65 overflow-hidden"
          >
          <div className="relative px-6 pt-16 pb-2.5 sm:px-10 sm:pt-20 sm:pb-2.5">
            <FloralToran className="absolute -top-1 left-0 right-0 opacity-85" />
            <div className="pointer-events-none absolute inset-2.5 rounded-[22px] border border-[#C89B3C]/35" />
            <CornerOrnament className="pointer-events-none absolute top-3 left-3 h-6 w-6 text-[#E8C97A]/80 sm:top-4 sm:left-4 sm:h-8 sm:w-8" />
            <CornerOrnament className="pointer-events-none absolute top-3 right-3 h-6 w-6 text-[#E8C97A]/80 sm:top-4 sm:right-4 sm:h-8 sm:w-8" flipX />
            <CornerOrnament className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 text-[#E8C97A]/80 sm:bottom-4 sm:left-4 sm:h-8 sm:w-8" flipY />
            <CornerOrnament className="pointer-events-none absolute bottom-3 right-3 h-6 w-6 text-[#E8C97A]/80 sm:bottom-4 sm:right-4 sm:h-8 sm:w-8" flipX flipY />

            <div className="relative z-10 mx-auto max-w-xl">
              <div className="mb-4 flex items-center justify-center gap-6">
              <img
                src="/images/ganesha-idol-crest.png"
                alt="Shri Ganesh Ji"
                className="h-10 sm:h-11 w-auto opacity-95"
              />
              <div className="h-8 w-px bg-[#E8C97A]/45" aria-hidden="true" />
              <img
                src="/images/shreenathji-idol-crest.png"
                alt="Shreenathji Bapa"
                className="h-10 sm:h-11 w-auto opacity-95"
              />
            </div>

            <p className="font-sanskrit text-sm sm:text-base text-[#F4D88A]/92 tracking-wide">
              ॐ नमः शिवाय · शुभं भवतु
            </p>

            <p className="mt-4 font-serif-royal italic text-xl sm:text-2xl text-[#FAF4E8] leading-relaxed">
              {tr.closingQuote}
            </p>

            <GoldDivider className="my-6" />

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8C97A]">
                {tr.complimentsLabel}
              </p>
              <p className="mt-2 font-serif-royal text-lg sm:text-xl text-[#FAF4E8] font-medium">
                {tr.complimentsNames}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm text-[#FAF4E8]/85">
              <a
                href="tel:+917043611905"
                className="inline-flex items-center gap-1.5 text-[#E8C97A] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C97A] rounded"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>
                  RSVP: {tr.contactName}, +91 7043611905
                </span>
              </a>
            </div>

            <p
              className={`mt-6 gold-foil-text-light ${
                lang === 'en'
                  ? 'font-display text-3xl sm:text-4xl tracking-[0.05em] px-4 py-1'
                  : 'font-display text-3xl font-bold leading-snug py-1'
              }`}
            >
              {tr.coupleFooter}
            </p>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#FAF4E8]/75">
              {footerDateCity}
            </p>

            <button
              type="button"
              onClick={scrollToTop}
              className="mt-5 cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-[#E8C97A]/40 bg-white/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E8C97A] hover:bg-white/12 transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tr.backToTop}</span>
            </button>

            <div className="mt-6 border-t border-[#E8C97A]/20 flex items-center justify-center py-4 sm:py-4.5">
              <CraftedByCredit variant="dark" />
            </div>
          </div>
          </div>
          </GlowCard>
        </ScrollStage3D>
      </div>
    </footer>
  );
}
