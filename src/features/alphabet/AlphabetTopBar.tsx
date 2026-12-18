import { ArrowLeft, Star, Volume2, VolumeX } from 'lucide-react';
import type { GreekLetterCurriculum } from '../../core/greekAlphabetCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import type { HomeworkStage } from './alphabetHelpers';

interface AlphabetTopBarProps {
  activeLetter: GreekLetterCurriculum | null;
  stage?: HomeworkStage;
  soundMuted: boolean;
  starBalance: number;
  onBack: () => void;
  onToggleSound: () => void;
}

export function AlphabetTopBar({
  activeLetter,
  stage = 1,
  soundMuted,
  starBalance,
  onBack,
  onToggleSound,
}: AlphabetTopBarProps) {
  const numericStage = stage === 'complete' ? 5 : stage;

  return (
    <header className="z-20 flex h-[56px] shrink-0 items-center justify-between gap-2 border-b-2 border-aegean-border/80 bg-cycladic-white/95 px-3 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onBack();
          }}
          aria-label={activeLetter ? 'Back to Alphabet Hub' : 'Back to Village'}
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        {activeLetter ? (
          <div className="flex min-w-0 items-center gap-1.5 rounded-xl border-2 border-olympus-gold-border/50 bg-olympus-cream px-2.5 py-1">
            <span className="text-[17px] font-black leading-none text-aegean-navy">
              {activeLetter.upper} {activeLetter.lower}
            </span>
            <span className="hidden truncate text-[12px] font-extrabold text-aegean-navy-muted sm:inline">
              • {activeLetter.nameEl}
            </span>
          </div>
        ) : (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[15px] font-black text-aegean-navy">Αλφάβητο</div>
            <div className="truncate text-[11px] font-extrabold text-aegean-cobalt">
              Greek Alphabet
            </div>
          </div>
        )}
      </div>

      {/* Center 5-stage progress dots (only in letter homework flow) */}
      {activeLetter ? (
        <div className="flex items-center gap-1.5" aria-label={`Stage ${numericStage} of 5`}>
          {[1, 2, 3, 4, 5].map((s) => {
            const isCurrent = stage === s;
            const isPast = stage === 'complete' || (typeof stage === 'number' && s < stage);
            return (
              <span
                key={s}
                className={`h-2.5 rounded-full transition-all ${
                  isCurrent
                    ? 'w-6 bg-aegean-cobalt'
                    : isPast
                      ? 'w-2.5 bg-emerald-500'
                      : 'w-2.5 bg-aegean-border'
                }`}
              />
            );
          })}
        </div>
      ) : null}

      {/* Right: Sound toggle + Star balance */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundMuted ? 'Unmute audio' : 'Mute audio'}
          className="myth-tactile myth-btn-white flex h-9 w-9 items-center justify-center rounded-xl"
        >
          {soundMuted ? (
            <VolumeX className="h-4 w-4 text-aegean-navy-muted" />
          ) : (
            <Volume2 className="h-4 w-4 text-aegean-cobalt" />
          )}
        </button>

        <div className="inline-flex items-center gap-1 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-1 text-[13px] font-black text-aegean-navy">
          <Star className="h-3.5 w-3.5 fill-olympus-gold text-olympus-gold-border" />
          <span>{starBalance}</span>
        </div>
      </div>
    </header>
  );
}
