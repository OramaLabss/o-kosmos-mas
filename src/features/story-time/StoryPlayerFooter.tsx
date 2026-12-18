import { EyeOff, Moon, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { AesopFable } from '../../core/types';
import { formatClock } from './storyTimeHelpers';

interface StoryPlayerFooterProps {
  isPlaying: boolean;
  chapterBadgeText: string;
  displayTime: number;
  duration: number;
  progressPercent: number;
  soundMuted: boolean;
  onTogglePlay: () => void;
  onSeek: (nextSeconds: number) => void;
  onToggleMute: () => void;
  onDimScreen: () => void;
}

export function StoryPlayerFooter({
  isPlaying,
  chapterBadgeText,
  displayTime,
  duration,
  progressPercent,
  soundMuted,
  onTogglePlay,
  onSeek,
  onToggleMute,
  onDimScreen,
}: StoryPlayerFooterProps) {
  return (
    <footer className="relative z-30 shrink-0 border-t-2 border-[#2A4684] bg-[#0D1B3E]/95 px-2 pb-[calc(4px+env(safe-area-inset-bottom))] pt-1 backdrop-blur-xs sm:px-3 sm:pt-1.5 md:px-5 md:pb-[calc(8px+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex w-full max-w-[1344px] items-center gap-2 rounded-[16px] border-2 border-[#2A4684] bg-[#14254E] px-2.5 py-1 sm:gap-3.5 sm:rounded-[18px] sm:px-4 sm:py-1.5">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause Greek narration' : 'Play Greek narration'}
          className="myth-tactile myth-btn-gold flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-11 sm:w-11"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[11.5px] font-extrabold text-moonlight-muted sm:text-[12.5px]">
            <span className="truncate text-[#F8FAFC]">Αφήγηση • {chapterBadgeText}</span>
            <span className="shrink-0 tabular-nums">
              {formatClock(displayTime)} / {formatClock(duration)}
            </span>
          </div>

          <div className="relative mt-1 flex items-center sm:mt-1.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#081229]">
              <div
                className="h-full rounded-full bg-olympus-gold transition-[width] duration-75 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={Math.min(displayTime, duration > 0 ? duration : 1)}
              onChange={(e) => onSeek(Number(e.target.value))}
              disabled={duration <= 0}
              aria-label="Story playback progress"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={soundMuted ? 'Unmute Greek narration' : 'Mute Greek narration'}
          className="myth-tactile myth-btn-night flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
        >
          {soundMuted ? (
            <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" />
          ) : (
            <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
          )}
        </button>

        <MythButton
          variant="cobalt"
          size="sm"
          icon={<EyeOff className="h-4 w-4" />}
          onClick={onDimScreen}
          aria-label="Screen Dim"
          className="!min-h-[40px] shrink-0 !px-3 sm:!min-h-[44px] sm:!px-4"
        >
          <span className="hidden text-[13.5px] font-black sm:inline">Χαμηλό Φως • Dim</span>
          <span className="text-[12.5px] font-black sm:hidden">Dim</span>
        </MythButton>
      </div>
    </footer>
  );
}

interface StoryDimOverlayProps {
  activeFable: AesopFable;
  isPlaying: boolean;
  onBrighten: () => void;
}

export function StoryDimOverlay({ activeFable, isPlaying, onBrighten }: StoryDimOverlayProps) {
  return (
    <button
      type="button"
      onClick={onBrighten}
      aria-label="Tap anywhere to brighten screen"
      className="myth-modal-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#040916]/[0.92] px-6 text-center backdrop-blur-xs"
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#2A4684] bg-[#0D1B3E] text-olympus-gold">
        <Moon className="h-10 w-10" />
      </div>
      <div className="space-y-2">
        <p className="text-xl font-black text-[#F8FAFC]">
          {activeFable.titleEl}{' '}
          <span className="text-olympus-gold">
            {isPlaying ? '• Παίζει ήρεμα' : '• Σε παύση'}
          </span>
        </p>
        <p className="text-sm font-bold text-moonlight-muted">
          {activeFable.title} {isPlaying ? '• Playing Calmly' : '• Paused'}
        </p>
        <div className="pt-2">
          <span className="inline-flex flex-col items-center rounded-2xl border border-[#2A4684] bg-[#14254E] px-6 py-3">
            <span className="text-sm font-black text-[#F8FAFC]">Άγγιξε οπουδήποτε για φως</span>
            <span className="text-xs font-bold text-moonlight-muted">
              Tap anywhere to brighten screen
            </span>
          </span>
        </div>
      </div>
    </button>
  );
}
