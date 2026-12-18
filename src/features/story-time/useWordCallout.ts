import { useCallback, useEffect, useRef, useState } from 'react';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { AesopFable, StoryImageHotspot } from '../../core/types';
import { WORD_CALLOUT_DURATION_MS, type ActiveWordCallout } from './storyTimeHelpers';

export function useWordCallout(activeHotspots: StoryImageHotspot[]) {
  const [discoveredWordsByFable, setDiscoveredWordsByFable] = useState<
    Record<string, GreekAudioId[]>
  >({});
  const [activeCallout, setActiveCallout] = useState<ActiveWordCallout | null>(null);
  const calloutTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (calloutTimeoutRef.current !== null) {
        window.clearTimeout(calloutTimeoutRef.current);
      }
    };
  }, []);

  const dismissWordCallout = useCallback(() => {
    if (calloutTimeoutRef.current !== null) {
      window.clearTimeout(calloutTimeoutRef.current);
      calloutTimeoutRef.current = null;
    }
    setActiveCallout(null);
  }, []);

  const markWordDiscovered = useCallback((fableId: string, wordId: GreekAudioId) => {
    setDiscoveredWordsByFable((prev) => {
      const existing = prev[fableId] ?? [];
      if (existing.includes(wordId)) return prev;
      return { ...prev, [fableId]: [...existing, wordId] };
    });
  }, []);

  const openWordCallout = useCallback(
    (
      fable: AesopFable,
      wordId: GreekAudioId,
      coords?: { xPct: number; yPct: number },
    ) => {
      if (calloutTimeoutRef.current !== null) {
        window.clearTimeout(calloutTimeoutRef.current);
        calloutTimeoutRef.current = null;
      }
      const hotspot =
        activeHotspots.find((h) => h.wordId === wordId) ??
        (fable.hotspots ?? []).find((h) => h.wordId === wordId);
      const xPct = coords?.xPct ?? hotspot?.xPct ?? 50;
      const yPct = coords?.yPct ?? hotspot?.yPct ?? 52;

      setActiveCallout({
        fableId: fable.id,
        wordId,
        xPct,
        yPct,
      });

      calloutTimeoutRef.current = window.setTimeout(() => {
        calloutTimeoutRef.current = null;
        setActiveCallout(null);
      }, WORD_CALLOUT_DURATION_MS);
    },
    [activeHotspots],
  );

  return {
    discoveredWordsByFable,
    activeCallout,
    dismissWordCallout,
    markWordDiscovered,
    openWordCallout,
  };
}
