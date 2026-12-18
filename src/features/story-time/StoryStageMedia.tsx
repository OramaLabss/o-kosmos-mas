import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { AesopFable, StoryImageHotspot } from '../../core/types';
import { StoryHotspotOverlay } from './StoryHotspotOverlay';
import type { ActiveWordCallout } from './storyTimeHelpers';

interface StoryStageMediaProps {
  activeFable: AesopFable;
  activeImageSrc: string;
  activeHotspots: StoryImageHotspot[];
  discoveredSet: Set<GreekAudioId>;
  readPromptWordId?: GreekAudioId;
  chapterNumber: number;
  totalChapters: number;
  chapterBadgeText: string;
  navHidden: boolean;
  progressPercent: number;
  visibleCallout: ActiveWordCallout | null;
  onHotspotClick: (hotspot: StoryImageHotspot) => void;
  onReplayCalloutWord: (wordId: GreekAudioId) => void;
  onDismissCallout: () => void;
}

export function StoryStageMedia({
  activeFable,
  activeImageSrc,
  activeHotspots,
  discoveredSet,
  readPromptWordId,
  chapterNumber,
  totalChapters,
  chapterBadgeText,
  navHidden,
  progressPercent,
  visibleCallout,
  onHotspotClick,
  onReplayCalloutWord,
  onDismissCallout,
}: StoryStageMediaProps) {
  const [prevImageSrc, setPrevImageSrc] = useState<string | null>(null);
  const [fadeInActive, setFadeInActive] = useState<boolean>(true);
  const lastImageRef = useRef<string>(activeImageSrc);

  useEffect(() => {
    if (lastImageRef.current !== activeImageSrc) {
      setPrevImageSrc(lastImageRef.current);
      lastImageRef.current = activeImageSrc;
      setFadeInActive(false);
      const raf = window.requestAnimationFrame(() => {
        setFadeInActive(true);
      });
      const clearTimer = window.setTimeout(() => {
        setPrevImageSrc(null);
      }, 550);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(clearTimer);
      };
    }
    return undefined;
  }, [activeImageSrc]);

  useEffect(() => {
    const urls = new Set<string>([activeFable.imageSrc]);
    for (const node of Object.values(activeFable.nodes ?? {})) {
      if (node.imageSrc) urls.add(node.imageSrc);
    }
    for (const url of urls) {
      const img = new Image();
      img.src = url;
    }
  }, [activeFable]);

  return (
    <div className="myth-book-media bg-[#081229]">
      {prevImageSrc ? (
        <img
          src={prevImageSrc}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
      ) : null}
      <img
        key={activeImageSrc}
        src={activeImageSrc}
        alt={`${activeFable.titleEl} (${activeFable.title})`}
        decoding="async"
        {...({ fetchpriority: 'high' } as Record<string, string>)}
        className={`relative h-full w-full object-cover transition-opacity duration-500 ease-out ${
          fadeInActive ? 'opacity-100' : 'opacity-0'
        }`}
        draggable={false}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
        style={{
          background:
            'linear-gradient(to top, rgba(20,37,78,0.96) 0%, rgba(20,37,78,0.45) 60%, rgba(20,37,78,0) 100%)',
        }}
      />

      <div
        className={`pointer-events-none absolute inset-x-0 z-10 flex items-center justify-between gap-2 ${
          navHidden ? 'bottom-2 px-2 sm:px-3' : 'top-0 p-2 sm:p-3'
        }`}
      >
        <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border-2 border-olympus-gold-border bg-[#0D1B3E]/90 px-2.5 py-1 backdrop-blur-xs sm:gap-2 sm:px-3">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-olympus-gold" />
          <span className="truncate text-[11.5px] font-black text-[#F8FAFC] sm:text-[13.5px]">
            {activeFable.titleEl}
          </span>
          <span className="hidden truncate text-[11.5px] font-bold text-moonlight-muted sm:inline">
            • {activeFable.title}
          </span>
        </div>

        <div
          aria-label={`Chapter ${chapterNumber} of ${totalChapters}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/92 px-2 py-1 backdrop-blur-xs sm:gap-2 sm:px-2.5"
        >
          <span className="text-[10.5px] font-black tracking-tight text-olympus-gold sm:text-[11.5px]">
            {chapterBadgeText}
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: totalChapters }, (_, i) => i + 1).map((step) => {
              const reached = step <= chapterNumber;
              const current = step === chapterNumber;
              return (
                <span
                  key={step}
                  className={`h-1.5 w-1.5 rounded-full transition-all sm:h-2 sm:w-2 ${
                    reached
                      ? `bg-olympus-gold ${
                          current
                            ? 'scale-125 shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                            : 'opacity-85 shadow-[0_0_4px_rgba(251,191,36,0.55)]'
                        }`
                      : 'border border-[#3B60A8] bg-[#0A1533]'
                  }`}
                />
              );
            })}
          </span>
        </div>
      </div>

      <StoryHotspotOverlay
        activeHotspots={activeHotspots}
        discoveredSet={discoveredSet}
        readPromptWordId={readPromptWordId}
        chapterNumber={chapterNumber}
        visibleCallout={visibleCallout}
        onHotspotClick={onHotspotClick}
        onReplayCalloutWord={onReplayCalloutWord}
        onDismissCallout={onDismissCallout}
      />

      {navHidden ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[3px] bg-[#081229]/80"
        >
          <div
            className="h-full bg-olympus-gold shadow-[0_0_8px_rgba(251,191,36,0.85)] transition-[width] duration-75 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
