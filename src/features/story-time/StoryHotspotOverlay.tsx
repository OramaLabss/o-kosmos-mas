import { Check, Sparkles, Volume2, X } from 'lucide-react';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import type { StoryImageHotspot } from '../../core/types';
import { getCalloutPositionStyle, type ActiveWordCallout } from './storyTimeHelpers';

interface StoryHotspotOverlayProps {
  activeHotspots: StoryImageHotspot[];
  discoveredSet: Set<GreekAudioId>;
  readPromptWordId?: GreekAudioId;
  chapterNumber: number;
  visibleCallout: ActiveWordCallout | null;
  onHotspotClick: (hotspot: StoryImageHotspot) => void;
  onReplayCalloutWord: (wordId: GreekAudioId) => void;
  onDismissCallout: () => void;
}

export function StoryHotspotOverlay({
  activeHotspots,
  discoveredSet,
  readPromptWordId,
  chapterNumber,
  visibleCallout,
  onHotspotClick,
  onReplayCalloutWord,
  onDismissCallout,
}: StoryHotspotOverlayProps) {
  const calloutEntry = visibleCallout ? GREEK_AUDIO_CATALOG[visibleCallout.wordId] : null;
  const calloutPos = visibleCallout
    ? getCalloutPositionStyle(visibleCallout.xPct, visibleCallout.yPct)
    : null;

  return (
    <>
      {activeHotspots.map((hotspot) => {
        const entry = GREEK_AUDIO_CATALOG[hotspot.wordId];
        if (!entry) return null;

        const isDiscovered = discoveredSet.has(hotspot.wordId);
        const isTargetPrompt =
          Boolean(readPromptWordId) &&
          hotspot.wordId === readPromptWordId &&
          !isDiscovered;
        const isActiveCallout = visibleCallout?.wordId === hotspot.wordId;
        const isAccentedChapter = hotspot.accentChapters?.includes(chapterNumber);

        return (
          <button
            key={hotspot.id}
            type="button"
            onClick={() => onHotspotClick(hotspot)}
            style={{ left: `${hotspot.xPct}%`, top: `${hotspot.yPct}%` }}
            aria-label={`${entry.el} (${entry.en}) — Tap to hear in Greek`}
            className="group absolute z-20 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-4 focus-visible:outline-olympus-gold sm:h-11 sm:w-11"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full ${
                isTargetPrompt
                  ? 'bg-olympus-gold/55 motion-safe:animate-ping'
                  : isAccentedChapter && !isDiscovered
                    ? 'bg-olympus-gold/35 motion-safe:animate-ping'
                    : 'bg-[#FFFBEB]/30 motion-safe:animate-pulse'
              }`}
            />

            {isTargetPrompt ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#FEF08A] bg-olympus-gold/30 shadow-[0_0_20px_rgba(251,191,36,0.95)]"
              />
            ) : null}

            <span
              className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform group-hover:scale-110 group-active:scale-95 sm:h-8 sm:w-8 ${
                isDiscovered
                  ? 'border-olive-green bg-olympus-gold text-aegean-navy shadow-[0_0_14px_rgba(251,191,36,0.7)]'
                  : isTargetPrompt
                    ? 'border-[#FEF08A] bg-olympus-gold text-aegean-navy ring-2 ring-olympus-gold/90 shadow-[0_0_18px_rgba(251,191,36,0.95)]'
                    : 'border-[#FFFBEB]/90 bg-[#0D1B3E]/80 text-[#FDE68A] ring-2 ring-olympus-gold/80 shadow-[0_0_12px_rgba(251,191,36,0.65)]'
              } ${isActiveCallout ? 'scale-110 ring-4 ring-[#FEF08A]' : ''}`}
            >
              {isDiscovered ? (
                <Check className="h-3.5 w-3.5 stroke-[3] sm:h-4 sm:w-4" />
              ) : isTargetPrompt ? (
                <Sparkles className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
            </span>
          </button>
        );
      })}

      {visibleCallout && calloutEntry && calloutPos ? (
        <div
          role="status"
          aria-live="polite"
          style={calloutPos.style}
          className={`myth-toast-enter absolute z-30 w-max max-w-[230px] rounded-2xl border-2 border-olympus-gold bg-[#FFFBEB] px-3 py-2 text-aegean-navy shadow-[0_10px_24px_rgba(4,9,22,0.55)] sm:max-w-[260px] sm:px-3.5 sm:py-2.5 ${calloutPos.alignClass}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[16px] font-black leading-tight text-aegean-navy sm:text-[18px]">
                {calloutEntry.el}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-bold text-aegean-navy-muted sm:text-[12px]">
                {calloutEntry.phonetic ? (
                  <span className="italic text-aegean-cobalt">{calloutEntry.phonetic}</span>
                ) : null}
                <span>• {calloutEntry.en}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onReplayCalloutWord(visibleCallout.wordId)}
              aria-label={`Replay ${calloutEntry.el}`}
              className="myth-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-xs"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-olympus-gold/40 pt-1 text-[10px] font-black text-olympus-gold-dark sm:text-[10.5px]">
            <span>Διάβασέ το δυνατά! • Say it aloud!</span>
            <button
              type="button"
              onClick={onDismissCallout}
              aria-label="Close word card"
              className="rounded-full p-0.5 text-aegean-navy-muted hover:text-aegean-navy"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
