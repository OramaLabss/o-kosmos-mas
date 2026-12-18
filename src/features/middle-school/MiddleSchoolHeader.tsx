import { ArrowLeft, Star, Volume2, VolumeX } from 'lucide-react';
import type { CurriculumLevel } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';

interface MiddleSchoolHeaderProps {
  activeLevel: CurriculumLevel | null;
  starBalance: number;
  soundMuted: boolean;
  onToggleSoundMuted: () => void;
  onNavigate: (path: string) => void;
}

export function MiddleSchoolHeader({
  activeLevel,
  starBalance,
  soundMuted,
  onToggleSoundMuted,
  onNavigate,
}: MiddleSchoolHeaderProps) {
  return (
    <>
      {/* Compact single-row top header */}
      <header className="z-20 flex h-[56px] shrink-0 items-center justify-between gap-2 border-b-2 border-aegean-border/80 bg-cycladic-white/95 px-3 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              if (activeLevel) {
                onNavigate('/kid/middle-school');
              } else {
                onNavigate('/kid');
              }
            }}
            aria-label={activeLevel ? 'Back to Middle School Hub' : 'Back to Village'}
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {activeLevel ? (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13.5px] font-black text-aegean-navy sm:text-[15px]">
                {activeLevel.titleEl}
              </div>
              <div className="truncate text-[11px] font-extrabold text-aegean-cobalt">
                {activeLevel.title}
              </div>
            </div>
          ) : (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[14px] font-black text-aegean-navy sm:text-[15px]">
                Δ-ΣΤ Δημοτικού
              </div>
              <div className="truncate text-[11px] font-extrabold text-aegean-cobalt">
                Middle School (Y3–6)
              </div>
            </div>
          )}
        </div>

        {/* Section Switcher pill (Lower School / Middle School / GCSE) */}
        <nav
          aria-label="School section switcher"
          className="hidden items-center rounded-full border-2 border-aegean-border bg-aegean-surface p-0.5 md:flex"
        >
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              onNavigate('/kid');
            }}
            className="rounded-full px-3 py-1 text-[11.5px] font-extrabold text-aegean-navy-muted transition hover:text-aegean-navy"
          >
            Lower (R–Y2)
          </button>
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              onNavigate('/kid/middle-school');
            }}
            className="rounded-full bg-aegean-cobalt px-3 py-1 text-[11.5px] font-black text-cycladic-white shadow-sm"
          >
            Middle (Y3–6)
          </button>
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              onNavigate('/kid/gcse');
            }}
            className="rounded-full px-3 py-1 text-[11.5px] font-extrabold text-aegean-navy-muted transition hover:text-aegean-navy"
          >
            GCSE (Y7–11)
          </button>
        </nav>

        {/* Right: Star Balance + Sound Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-1 text-[13px] font-black text-aegean-navy">
            <Star className="h-4 w-4 fill-olympus-gold text-olympus-gold-border" />
            <span>{starBalance}</span>
          </div>
          <button
            type="button"
            onClick={onToggleSoundMuted}
            aria-label={soundMuted ? 'Unmute sounds' : 'Mute sounds'}
            className="myth-tactile myth-btn-white flex h-10 w-10 items-center justify-center rounded-xl"
          >
            {soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Mobile compact section switcher strip */}
      <div className="flex shrink-0 items-center justify-center gap-1.5 border-b border-aegean-border/60 bg-cycladic-white/80 px-3 py-1.5 md:hidden">
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onNavigate('/kid');
          }}
          className="rounded-full border border-aegean-border bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-aegean-navy-muted"
        >
          Lower (R–Y2)
        </button>
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onNavigate('/kid/middle-school');
          }}
          className="rounded-full bg-aegean-cobalt px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm"
        >
          Middle (Y3–6)
        </button>
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onNavigate('/kid/gcse');
          }}
          className="rounded-full border border-aegean-border bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-aegean-navy-muted"
        >
          GCSE (Y7–11)
        </button>
      </div>
    </>
  );
}
