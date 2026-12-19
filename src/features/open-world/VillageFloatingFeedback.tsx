import { Volume2 } from 'lucide-react';
import type { GreekAudioEntry, GreekAudioId } from '../../core/greekAudioCatalog';
import type { PlayfulVillageReaction } from '../../core/villageStarShop';

interface VillageFloatingFeedbackProps {
  tappedWordEntry: GreekAudioEntry | null;
  activePlayfulReaction: PlayfulVillageReaction | null;
  onReplayWord: (wordId: GreekAudioId) => void;
}

export function VillageFloatingFeedback({
  tappedWordEntry,
  activePlayfulReaction,
  onReplayWord,
}: VillageFloatingFeedbackProps) {
  if (!tappedWordEntry && !activePlayfulReaction) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.65rem)] z-30 flex flex-col items-center gap-1.5 pr-14 pl-3 md:top-[calc(env(safe-area-inset-top)+4.75rem)] md:px-3">
      {tappedWordEntry ? (
        <div
          role="status"
          aria-live="polite"
          className="myth-panel-static pointer-events-auto flex max-w-[min(92vw,380px)] items-center gap-3 rounded-full border-aegean-cobalt bg-cycladic-white/95 py-1.5 pr-2 pl-4 shadow-lg backdrop-blur-md"
        >
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-black text-aegean-navy sm:text-[15.5px]">
              {tappedWordEntry.el} • {tappedWordEntry.en}
            </div>
            {tappedWordEntry.phonetic ? (
              <div className="truncate text-[11.5px] font-bold italic text-aegean-cobalt">
                {tappedWordEntry.phonetic}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onReplayWord(tappedWordEntry.id)}
            aria-label={`Άκουσε ξανά: ${tappedWordEntry.el} • Replay ${tappedWordEntry.en}`}
            title="Replay Greek Pronunciation"
            className="myth-tactile myth-btn-white flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <Volume2 className="h-4 w-4 text-aegean-cobalt" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {activePlayfulReaction ? (
        <div
          role="status"
          aria-live="polite"
          className="myth-panel-static flex max-w-[min(92vw,360px)] items-center gap-2 rounded-full border-olympus-gold-border bg-olympus-gold/95 px-3.5 py-1.5 text-center shadow-lg backdrop-blur-md"
        >
          <span className="text-[16px] leading-none" aria-hidden="true">
            {activePlayfulReaction.emoji}
          </span>
          <span className="truncate text-[12.5px] font-black text-aegean-navy sm:text-[13.5px]">
            {activePlayfulReaction.titleEl} • {activePlayfulReaction.titleEn}
          </span>
        </div>
      ) : null}
    </div>
  );
}
