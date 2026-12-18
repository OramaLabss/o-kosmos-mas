import { ArrowRightLeft, Volume2, VolumeX } from 'lucide-react';
import { MythAvatar, MythCrest } from '../../../components/ui/MythPrimitives';
import { SchoolBrandPill } from '../../../components/ui/SchoolBrandBadge';
import type { ChildProfile, Classroom } from '../../../core/types';

interface ChildTopBarProps {
  activeChild: ChildProfile;
  classroom: Classroom | null;
  currentLevel: number;
  soundMuted: boolean;
  onSwitchProfile: () => void;
  onToggleSoundMuted: () => void;
}

export function ChildTopBar({
  activeChild,
  classroom,
  currentLevel,
  soundMuted,
  onSwitchProfile,
  onToggleSoundMuted,
}: ChildTopBarProps) {
  const showSchoolBrand = Boolean(activeChild.classroomId && classroom);

  return (
    <header className="relative shrink-0 z-30 w-full px-2.5 pt-[max(0.45rem,env(safe-area-inset-top))] pb-1 sm:px-6 sm:pt-[max(0.65rem,env(safe-area-inset-top))] sm:pb-2">
      <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-2">
        {/* Left: Clickable Child Switch Pill */}
        <button
          type="button"
          onClick={onSwitchProfile}
          aria-label={`Αλλαγή προφίλ από ${activeChild.displayName} (Switch explorer)`}
          className="myth-tactile myth-btn-white inline-flex min-h-[42px] items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 sm:min-h-[50px] sm:gap-2.5 sm:py-1.5 sm:pl-1.5 sm:pr-4"
        >
          <MythAvatar
            name={activeChild.displayName}
            wearable={activeChild.wearable}
            companion={activeChild.companion}
            size="sm"
          />
          <span className="max-w-[92px] truncate text-[13.5px] font-black text-aegean-navy sm:max-w-none sm:text-[16px]">
            {activeChild.displayName}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-aegean-mist px-1.5 py-0.5 text-[11px] font-extrabold text-aegean-cobalt sm:px-2.5 sm:py-1 sm:text-[12px]">
            <ArrowRightLeft className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            <span className="hidden min-[400px]:inline">Αλλαγή</span>
            <span className="hidden text-[11px] font-bold text-aegean-navy-muted sm:inline">
              • Switch
            </span>
          </span>
        </button>

        {/* Center: Clickable Mythiko Chorio Wordmark on Tablet/Desktop + Optional School Co-Brand Pill */}
        <div className="hidden min-w-0 items-center gap-2 md:inline-flex">
          <div className="myth-panel-static inline-flex shrink-0 items-center rounded-full px-4 py-1.5">
            <MythCrest clickable primary="el" />
          </div>
          {showSchoolBrand && classroom ? (
            <SchoolBrandPill
              schoolName={classroom.schoolName}
              logoUrl={classroom.schoolLogoUrl}
              className="hidden max-w-[240px] lg:inline-flex"
            />
          ) : null}
        </div>

        {/* Right: Olympus Gold Level/Stars Pill + Sound Mute Toggle */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div
            className="inline-flex min-h-[38px] items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2.5 py-1 text-[12.5px] font-black text-aegean-navy tabular-nums sm:min-h-[44px] sm:px-4 sm:py-1.5 sm:text-[15px]"
            aria-label={`Επίπεδο ${currentLevel}, ${activeChild.starBalance} αστέρια (Level ${currentLevel}, ${activeChild.starBalance} stars)`}
          >
            <span className="sm:hidden">
              Επ. {currentLevel} • {activeChild.starBalance} ★
            </span>
            <span className="hidden sm:inline">
              Επίπεδο {currentLevel} • {activeChild.starBalance} ★
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleSoundMuted}
            aria-label={soundMuted ? 'Άνοιγμα ήχου (Unmute sound)' : 'Σίγαση (Mute sound)'}
            aria-pressed={soundMuted}
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12"
          >
            {soundMuted ? (
              <VolumeX
                className="h-5 w-5 stroke-[2.5] text-aegean-navy sm:h-6 sm:w-6"
                aria-hidden="true"
              />
            ) : (
              <Volume2
                className="h-5 w-5 stroke-[2.5] text-aegean-cobalt sm:h-6 sm:w-6"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>

      {showSchoolBrand && classroom ? (
        <div className="mt-1 flex w-full justify-center lg:hidden">
          <SchoolBrandPill
            schoolName={classroom.schoolName}
            logoUrl={classroom.schoolLogoUrl}
          />
        </div>
      ) : null}
    </header>
  );
}
