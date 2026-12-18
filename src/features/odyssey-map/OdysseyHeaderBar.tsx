import { ArrowLeft, Compass, Volume2, VolumeX } from 'lucide-react';
import { BilingualLabel, GreekWordChip, MythBadge } from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import type { Classroom } from '../../core/types';
import { AEGEAN_SCENERY_WORDS } from './archipelagoLayout';

interface OdysseyHeaderBarProps {
  isSchoolLinked: boolean;
  classroom: Classroom | null;
  earnedStars: number;
  totalPossibleStars: number;
  soundMuted: boolean;
  onNavigateHome: () => void;
  onToggleMute: () => void;
}

export function OdysseyHeaderBar({
  isSchoolLinked,
  classroom,
  earnedStars,
  totalPossibleStars,
  soundMuted,
  onNavigateHome,
  onToggleMute,
}: OdysseyHeaderBarProps) {
  return (
    <header className="relative z-30 shrink-0 border-b-2 border-aegean-border bg-cycladic-white/95 px-2.5 py-1.5 backdrop-blur-xs md:px-6 md:py-2.5">
      <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onNavigateHome}
            aria-label="Αρχική • Home"
            className="myth-tactile myth-btn-white inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-black sm:h-10 sm:px-3.5 sm:text-[14px]"
          >
            <ArrowLeft className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
            <span>Αρχική</span>
          </button>
          <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-aegean-border bg-aegean-mist px-2.5 py-1 sm:rounded-2xl sm:border-2 sm:px-3.5 sm:py-1.5">
            <Compass className="h-4 w-4 shrink-0 text-aegean-cobalt sm:h-5 sm:w-5" aria-hidden="true" />
            <span className="truncate text-[13px] font-black text-aegean-navy sm:hidden">
              Χάρτης
            </span>
            <BilingualLabel
              el="Χάρτης Οδύσσειας"
              en="Odyssey Map"
              primary="el"
              className="hidden sm:flex"
              primaryClassName="text-[15px]"
              secondaryClassName="text-[11px]"
            />
          </div>
        </div>

        {/* Center Bilingual Mode Badge (md+ only to keep mobile top bar a single slim row) */}
        <div className="hidden justify-center md:flex">
          {isSchoolLinked && classroom ? (
            <div
              className="inline-flex max-w-full items-center gap-2 rounded-full border-2 border-aegean-border bg-cycladic-white py-1 pl-1.5 pr-3.5 text-[13px] font-extrabold text-aegean-navy"
              title={`${classroom.schoolName} • Τάξη ${classroom.teacherDisplayName} • Term ${classroom.activeTerm}`}
            >
              <SchoolLogoAvatar
                schoolName={classroom.schoolName}
                logoUrl={classroom.schoolLogoUrl}
                size="xs"
              />
              <span className="truncate">{classroom.schoolName}</span>
              <span className="hidden shrink-0 text-aegean-navy-muted lg:inline">
                • Τάξη {classroom.teacherDisplayName}
              </span>
              <span className="shrink-0 rounded-full border border-olive-green/30 bg-olive-tint px-2 py-0.5 text-[11.5px] font-black text-olive-green">
                Term {classroom.activeTerm}
              </span>
            </div>
          ) : (
            <MythBadge tone="cobalt" className="px-4 py-1.5 text-[13px]">
              <span>Οικογενειακή Λειτουργία • Family Mode</span>
            </MythBadge>
          )}
        </div>

        {/* Right Stars & Sound */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <MythBadge tone="gold" className="px-2.5 py-1 text-[12.5px] tabular-nums sm:px-3.5 sm:py-1.5 sm:text-[14px]">
            <span>
              {earnedStars}/{totalPossibleStars} ★
            </span>
          </MythBadge>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={soundMuted ? 'Unmute sound' : 'Mute sound'}
            className="myth-tactile myth-btn-white flex h-9 w-9 items-center justify-center rounded-full sm:h-11 sm:w-11 sm:rounded-2xl"
          >
            {soundMuted ? (
              <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" />
            ) : (
              <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

export function AegeanSceneryWordsBar() {
  return (
    <section
      aria-label="Aegean Map Greek Words"
      className="mx-auto flex w-full max-w-[1120px] items-center gap-2 overflow-x-auto rounded-[18px] border-2 border-aegean-border bg-cycladic-white/90 px-2.5 py-1.5 backdrop-blur-xs sm:justify-between sm:rounded-[22px] sm:px-4 sm:py-2.5"
    >
      <span className="shrink-0 text-[12px] font-black text-aegean-cobalt sm:hidden">
        Αιγαίο:
      </span>
      <BilingualLabel
        el="Άκουσε το Αιγαίο!"
        en="Tap Aegean words to hear Greek"
        primary="el"
        className="hidden shrink-0 text-left sm:flex"
        primaryClassName="text-[14.5px]"
        secondaryClassName="text-[11.5px]"
      />
      <div className="flex shrink-0 items-center gap-1.5 sm:flex-wrap sm:justify-center sm:gap-2">
        {AEGEAN_SCENERY_WORDS.map((wordId) => (
          <GreekWordChip key={wordId} audioId={wordId} showPhonetic />
        ))}
      </div>
    </section>
  );
}
