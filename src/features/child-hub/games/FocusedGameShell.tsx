import type { ReactNode } from 'react';
import { ArrowLeft, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { MythBadge } from '../../../components/ui/MythPrimitives';

interface FocusedGameShellProps {
  titleEl: string;
  titleEn?: string;
  titleIcon?: ReactNode;
  themeBadge?: { emoji?: string; label: string } | null;
  starBalance?: number;
  sessionEarnedStars?: number;
  soundMuted: boolean;
  onToggleSoundMuted: () => void;
  exitLabel: string;
  onExit: () => void;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Shared distraction-free full-page in-game layout used by both
 * Greek Mini-Games and Odyssey Map Island Quests.
 */
export function FocusedGameShell({
  titleEl,
  titleEn,
  titleIcon,
  themeBadge,
  starBalance,
  sessionEarnedStars = 0,
  soundMuted,
  onToggleSoundMuted,
  exitLabel,
  onExit,
  maxWidthClass = 'max-w-[1040px]',
  children,
}: FocusedGameShellProps) {
  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#EDF5FF] to-[#FFFFFF]">
      {/* Minimal Single-Row Focus Top Bar — Exit + Title + Stars + Mute */}
      <header className="z-30 w-full shrink-0 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1.5 sm:px-5 sm:pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className={`mx-auto flex h-11 w-full ${maxWidthClass} items-center justify-between gap-2`}>
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              aria-label={exitLabel}
              className="myth-tactile myth-btn-white inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-black text-aegean-navy sm:px-3.5"
            >
              <ArrowLeft className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
              <span>Έξοδος</span>
            </button>

            <MythBadge tone="cobalt" className="min-w-0 truncate py-1 text-[12px] sm:text-[13px]">
              {titleIcon}
              <span className="truncate">{titleEl}</span>
              {titleEn ? (
                <span className="hidden truncate font-bold opacity-85 md:inline">• {titleEn}</span>
              ) : null}
            </MythBadge>

            {themeBadge ? (
              <MythBadge
                tone="gold"
                className="hidden min-w-0 truncate py-1 text-[12px] sm:inline-flex"
              >
                {themeBadge.emoji ? <span aria-hidden="true">{themeBadge.emoji}</span> : null}
                <span className="truncate">{themeBadge.label}</span>
              </MythBadge>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {sessionEarnedStars > 0 ? (
              <MythBadge tone="olive" className="hidden tabular-nums sm:inline-flex">
                <Sparkles className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />+
                {sessionEarnedStars} ★
              </MythBadge>
            ) : null}

            {typeof starBalance === 'number' ? (
              <span className="inline-flex h-10 items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-3 text-[13px] font-black text-aegean-navy tabular-nums">
                {starBalance} ★
              </span>
            ) : null}

            <button
              type="button"
              onClick={onToggleSoundMuted}
              aria-label={soundMuted ? 'Unmute audio' : 'Mute audio'}
              className={`myth-tactile flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                soundMuted ? 'myth-btn-navy opacity-90' : 'myth-btn-white'
              }`}
            >
              {soundMuted ? (
                <VolumeX className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Distraction-Free Centered Game Stage */}
      <main className="min-h-0 flex-1 w-full overflow-y-auto px-3 py-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-4">
        <div className={`mx-auto flex min-h-full w-full ${maxWidthClass} flex-col justify-center`}>
          {children}
        </div>
      </main>
    </div>
  );
}
