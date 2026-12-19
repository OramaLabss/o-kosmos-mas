import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useRoomStore } from '../../store/useRoomStore';

export interface KidControlsProps {
  playCornerCelebrationCount: number;
  hudHidden?: boolean;
}

/**
 * Lightweight 3D-world feedback overlay (Play Rug celebration badge).
 * Character wearables, decoration/theme switches, voice, camera, and audio
 * controls now live inside VillageSettingsModal so the 3D village stays unobstructed.
 */
export function KidControls({ playCornerCelebrationCount }: KidControlsProps) {
  const isOnPlayCorner = useRoomStore((s) => s.isOnPlayCorner);
  const [dismissedCelebrationCount, setDismissedCelebrationCount] = useState(0);

  const showRugCelebration =
    playCornerCelebrationCount > 0 && dismissedCelebrationCount !== playCornerCelebrationCount;

  useEffect(() => {
    if (playCornerCelebrationCount === 0) return;
    const timer = window.setTimeout(
      () => setDismissedCelebrationCount(playCornerCelebrationCount),
      3200,
    );
    return () => window.clearTimeout(timer);
  }, [playCornerCelebrationCount]);

  if (!isOnPlayCorner && !showRugCelebration) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.5rem)] z-30 flex justify-center px-4">
      <div
        role="status"
        aria-label="Play Corner Active"
        className="myth-panel-static animate-bounce rounded-full border-olympus-gold-border bg-olympus-gold px-4 py-1.5 text-sm font-black text-aegean-navy shadow-md sm:text-base"
      >
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          Μπράβο! • Play Rug
        </span>
      </div>
    </div>
  );
}
