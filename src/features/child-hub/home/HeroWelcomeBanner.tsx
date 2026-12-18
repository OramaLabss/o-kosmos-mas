import { useState } from 'react';
import { BookOpen, Volume2 } from 'lucide-react';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../../core/greekAudioCatalog';
import { playGreekAudio } from '../../../services/mythAudio';

interface HeroCompanion {
  id: 'pegasus' | 'owl' | 'dolphin';
  audioId: GreekAudioId;
  imgSrc: string;
  el: string;
  en: string;
}

const HERO_COMPANIONS: HeroCompanion[] = [
  {
    id: 'pegasus',
    audioId: 'word_pigasos',
    imgSrc: '/images/mythiko/pegasus.png',
    el: 'Πήγασος',
    en: 'Pegasus',
  },
  {
    id: 'owl',
    audioId: 'word_koukouvagia',
    imgSrc: '/images/mythiko/owl.png',
    el: 'Κουκουβάγια',
    en: 'Owl',
  },
  {
    id: 'dolphin',
    audioId: 'word_delfini',
    imgSrc: '/images/mythiko/dolphin.png',
    el: 'Δελφίνι',
    en: 'Dolphin',
  },
];

interface HeroWelcomeBannerProps {
  childName: string;
  onOpenAlphabet: () => void;
}

export function HeroWelcomeBanner({ childName, onOpenAlphabet }: HeroWelcomeBannerProps) {
  const [activeCompanionAudio, setActiveCompanionAudio] = useState<GreekAudioId | null>(null);
  const activeSpeechEntry = activeCompanionAudio
    ? GREEK_AUDIO_CATALOG[activeCompanionAudio]
    : null;

  return (
    <section
      aria-label="Hero welcome banner"
      className="rounded-[20px] border-[2.5px] border-aegean-navy bg-cycladic-white px-3 py-2 shadow-[0_4px_0_#0B2545] sm:rounded-[28px] sm:border-[3px] sm:px-5 sm:py-3.5 sm:shadow-[0_5px_0_#0B2545]"
    >
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-5">
        {/* Clickable Companions Strip (single compact row on mobile) */}
        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
          {HERO_COMPANIONS.map((companion) => {
            const isSelected = activeCompanionAudio === companion.audioId;
            return (
              <button
                key={companion.id}
                type="button"
                onClick={() => {
                  setActiveCompanionAudio(companion.audioId);
                  playGreekAudio(companion.audioId);
                }}
                aria-label={`Hear ${companion.el} (${companion.en}) in Greek`}
                className={`myth-tactile inline-flex min-w-0 items-center gap-1.5 rounded-xl border-2 border-aegean-cobalt bg-olympus-cream p-1 pr-1.5 text-left shadow-[0_2px_0_#0B4F9C] active:translate-y-[2px] active:shadow-[0_1px_0_#0B4F9C] sm:gap-2 sm:rounded-2xl sm:p-1.5 sm:pr-2.5 sm:shadow-[0_3px_0_#0B4F9C] ${
                  isSelected ? 'ring-3 ring-olympus-gold sm:ring-4' : 'hover:bg-[#FEF3C7]'
                }`}
              >
                <img
                  src={companion.imgSrc}
                  alt={companion.en}
                  className="h-8 w-8 shrink-0 rounded-lg object-cover sm:h-11 sm:w-11 sm:rounded-xl"
                  draggable={false}
                />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate text-[11.5px] font-black text-aegean-navy sm:text-[13px]">
                    {companion.el}
                  </span>
                  <span className="hidden truncate text-[10.5px] font-bold text-aegean-navy-muted sm:inline">
                    {companion.en}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Bold Greek-first Greeting (swaps in-place with 0px layout shift) */}
        <div className="flex flex-1 items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="grid">
              {/* Invisible height baseline to guarantee 0px vertical shift across breakpoints */}
              <div
                aria-hidden="true"
                className="invisible pointer-events-none select-none col-start-1 row-start-1 min-h-[42px] flex flex-col justify-center sm:min-h-[54px]"
              >
                <span className="text-[17px] font-black leading-[1.15] tracking-tight sm:text-[25px]">
                  Γεια σου, {childName}!
                </span>
                <span className="mt-0.5 text-[12px] font-bold sm:text-[14.5px]">
                  Τι θα παίξουμε σήμερα; • What shall we play today?
                </span>
              </div>

              {activeSpeechEntry ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="col-start-1 row-start-1 min-h-[42px] flex flex-col justify-center sm:min-h-[54px]"
                >
                  <div className="flex items-center gap-1.5">
                    <Volume2
                      className="h-4 w-4 shrink-0 text-aegean-cobalt sm:h-5 sm:w-5"
                      aria-hidden="true"
                    />
                    <h1 className="truncate text-[16.5px] font-black leading-[1.15] tracking-tight text-aegean-navy sm:text-[23px]">
                      «{activeSpeechEntry.el}!»{' '}
                      <span className="text-[13px] font-extrabold text-aegean-navy-muted sm:text-[17px]">
                        • {activeSpeechEntry.en}
                      </span>
                    </h1>
                  </div>
                  <p className="mt-0.5 truncate text-[11.5px] font-bold text-aegean-cobalt sm:text-[14px]">
                    {activeSpeechEntry.phonetic
                      ? `${activeSpeechEntry.phonetic} • Greek companion word`
                      : 'Ελληνικά • Greek companion word'}
                  </p>
                </div>
              ) : (
                <div className="col-start-1 row-start-1 min-h-[42px] flex flex-col justify-center sm:min-h-[54px]">
                  <h1 className="truncate text-[17px] font-black leading-[1.15] tracking-tight text-aegean-navy sm:text-[25px]">
                    Γεια σου, {childName}!
                  </h1>
                  <p className="mt-0.5 truncate text-[12px] font-bold text-aegean-navy-muted sm:text-[14.5px]">
                    Τι θα παίξουμε σήμερα; • What shall we play today?
                  </p>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAlphabet}
            aria-label="Αλφάβητο (Greek Alphabet Practice)"
            className="myth-tactile myth-btn-gold inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-2.5 py-1.5 text-[12px] font-black text-aegean-navy sm:px-3.5 sm:py-2 sm:text-[13.5px]"
          >
            <BookOpen className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
            <span className="leading-tight">
              Αλφάβητο <span className="hidden sm:inline font-extrabold">• Alphabet</span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
