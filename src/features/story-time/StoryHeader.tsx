import {
  ArrowLeft,
  Clock,
  Library,
  Maximize2,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { BilingualLabel, MythButton } from '../../components/ui/MythPrimitives';
import { formatClock, type SleepTimerOption } from './storyTimeHelpers';

interface StoryHeaderProps {
  navHidden: boolean;
  guestPreview: boolean;
  isPlaying: boolean;
  duration: number;
  progressPercent: number;
  fablesCount: number;
  autoPlay: boolean;
  sleepTimerOption: SleepTimerOption;
  sleepRemainingSeconds: number | null;
  onBackHome: () => void;
  onGoToWelcome: () => void;
  onTogglePlay: () => void;
  onToggleAutoPlay: () => void;
  onCycleSleepTimer: () => void;
  onOpenFableDrawer: () => void;
  onSetNavHidden: (hidden: boolean) => void;
}

export function StoryHeader({
  navHidden,
  guestPreview,
  isPlaying,
  duration,
  progressPercent,
  fablesCount,
  autoPlay,
  sleepTimerOption,
  sleepRemainingSeconds,
  onBackHome,
  onGoToWelcome,
  onTogglePlay,
  onToggleAutoPlay,
  onCycleSleepTimer,
  onOpenFableDrawer,
  onSetNavHidden,
}: StoryHeaderProps) {
  if (navHidden) {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+8px)] z-40 flex items-center justify-between px-3 sm:px-4">
        <button
          type="button"
          onClick={onBackHome}
          aria-label={guestPreview ? 'Επιστροφή • Back' : 'Αρχική • Home'}
          className="myth-tactile pointer-events-auto flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/80 px-2.5 text-[11.5px] font-black text-[#F8FAFC] shadow-lg backdrop-blur-md hover:border-olympus-gold"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          {guestPreview ? <span className="hidden sm:inline">Επιστροφή • Back</span> : null}
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#3B60A8]/80 bg-[#0D1B3E]/70 p-1 shadow-lg backdrop-blur-md">
          {guestPreview ? (
            <button
              type="button"
              onClick={onGoToWelcome}
              className="myth-tactile inline-flex h-8 items-center gap-1 rounded-full border border-olympus-gold-border bg-olympus-gold px-2 text-[11px] font-black text-aegean-navy shadow-sm sm:h-9 sm:px-3 sm:text-[12px]"
            >
              <span className="sm:hidden">Εγγραφή</span>
              <span className="hidden sm:inline">Εγγραφή • Sign Up</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause Greek narration' : 'Play Greek narration'}
            className={`myth-tactile relative flex h-9 w-9 items-center justify-center rounded-full bg-olympus-gold text-aegean-navy shadow-sm ${
              isPlaying ? 'ring-2 ring-olympus-gold/70 ring-offset-2 ring-offset-[#0D1B3E]' : ''
            }`}
          >
            {isPlaying && duration > 0 ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              >
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke="rgba(11,37,69,0.22)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke="#0B2545"
                  strokeWidth="2.5"
                  strokeDasharray={100.53}
                  strokeDashoffset={100.53 * (1 - progressPercent / 100)}
                  strokeLinecap="round"
                />
              </svg>
            ) : null}
            {isPlaying ? (
              <Pause className="relative z-10 h-4 w-4 fill-current" />
            ) : (
              <Play className="relative z-10 ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSetNavHidden(false)}
            aria-label="Show navigation and story controls"
            className="myth-tactile inline-flex h-9 items-center gap-1.5 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/80 px-2.5 text-[11.5px] font-black text-[#F8FAFC] backdrop-blur-md hover:border-olympus-gold"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-olympus-gold" />
            <span className="hidden sm:inline">Μενού</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <header className="relative z-30 flex h-11 shrink-0 items-center border-b-2 border-[#2A4684] bg-[#0D1B3E]/92 px-2.5 backdrop-blur-xs sm:h-12 sm:px-3 md:px-5">
      <div className="mx-auto flex w-full max-w-[1344px] items-center justify-between gap-1 sm:gap-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <MythButton
            variant="night"
            size="sm"
            icon={<ArrowLeft className="h-4 w-4" />}
            aria-label={guestPreview ? 'Επιστροφή • Back' : 'Αρχική • Home'}
            onClick={onBackHome}
            className="!min-h-[36px] !px-2 sm:!min-h-[42px] sm:!px-3.5"
          >
            {guestPreview ? (
              <span className="text-[12.5px] font-black sm:text-[14px]">
                Επιστροφή<span className="hidden sm:inline"> • Back</span>
              </span>
            ) : (
              <span className="hidden text-[13.5px] font-black sm:inline sm:text-[14.5px]">
                Αρχική
              </span>
            )}
          </MythButton>

          <div className="hidden min-w-0 sm:block">
            <BilingualLabel
              el="Ώρα Παραμυθιού"
              en="Story Time • Aesop's Fables"
              primary="el"
              dark
              primaryClassName="truncate text-[16px] sm:text-[19px] tracking-tight"
              secondaryClassName="truncate text-[11px]"
            />
          </div>

          <span className="hidden items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2.5 py-0.5 text-[11px] font-black tracking-wide text-aegean-navy xl:inline-flex">
            ΜΥΘΟΙ ΑΙΣΩΠΟΥ • AESOP&apos;S FABLES
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {guestPreview ? (
            <MythButton
              variant="gold"
              size="sm"
              onClick={onGoToWelcome}
              className="!min-h-[36px] !px-2.5 sm:!min-h-[40px] sm:!px-3.5"
            >
              <span className="text-[11.5px] font-black sm:text-[13px]">
                Εγγραφή • Sign Up Free
              </span>
            </MythButton>
          ) : (
            <MythButton
              variant="gold"
              size="sm"
              icon={<Library className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
              onClick={onOpenFableDrawer}
              className="!min-h-[36px] !px-2 sm:!min-h-[40px] sm:!px-3 xl:hidden"
            >
              <span className="text-[11.5px] font-black sm:hidden">Μύθοι</span>
              <span className="hidden text-[13px] font-black sm:inline">
                Μύθοι ({fablesCount})
              </span>
            </MythButton>
          )}

          <MythButton
            variant={autoPlay ? 'gold' : 'night'}
            size="sm"
            icon={
              <Sparkles
                className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                  autoPlay ? 'text-aegean-navy' : 'text-olympus-gold'
                }`}
              />
            }
            onClick={onToggleAutoPlay}
            aria-pressed={autoPlay}
            aria-label={`Bedtime Auto-Play: ${autoPlay ? 'ON' : 'OFF'}`}
            className="!min-h-[36px] !px-2 sm:!min-h-[42px] sm:!px-3"
          >
            <span
              className={`text-[11.5px] font-black sm:text-[13px] ${
                autoPlay ? 'text-aegean-navy' : 'text-[#F8FAFC]'
              }`}
            >
              Αυτόματο
              <span className="hidden md:inline"> • Auto</span>
            </span>
          </MythButton>

          <MythButton
            variant="night"
            size="sm"
            icon={<Clock className="h-3.5 w-3.5 text-olympus-gold sm:h-4 sm:w-4" />}
            onClick={onCycleSleepTimer}
            aria-label={`Sleep Timer: ${sleepTimerOption}`}
            className="!min-h-[36px] !px-2 tabular-nums sm:!min-h-[42px] sm:!px-3"
          >
            <span className="text-[11.5px] font-black sm:text-[13px]">
              {sleepRemainingSeconds !== null
                ? formatClock(sleepRemainingSeconds)
                : sleepTimerOption}
            </span>
          </MythButton>

          <MythButton
            variant="night"
            size="sm"
            icon={<Maximize2 className="h-3.5 w-3.5 text-olympus-gold sm:h-4 sm:w-4" />}
            onClick={() => onSetNavHidden(true)}
            aria-label="Εστίαση • Hide Nav"
            className="!min-h-[36px] !px-2 sm:!min-h-[42px] sm:!px-3"
          >
            <span className="hidden text-[12px] font-black sm:inline sm:text-[13px]">
              Εστίαση
              <span className="hidden lg:inline"> • Hide Nav</span>
            </span>
          </MythButton>
        </div>
      </div>
    </header>
  );
}
