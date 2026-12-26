import { Play } from 'lucide-react';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { playGreekAudio } from '../../../services/mythAudio';

interface AudioPlayCircleButtonProps {
  audioId: GreekAudioId;
  label?: string;
  ariaLabel?: string;
  size?: 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}

/**
 * Unmistakable centered yellow circular Play button for listening to the
 * primary Greek word or prompt in-game. Greys out when `disabled` is true.
 */
export function AudioPlayCircleButton({
  audioId,
  label = 'Άκουσε • Listen',
  ariaLabel = 'Play Greek audio',
  size = 'lg',
  disabled = false,
  className = '',
}: AudioPlayCircleButtonProps) {
  const circleSize =
    size === 'md'
      ? 'h-16 w-16 sm:h-20 sm:w-20'
      : 'h-20 w-20 sm:h-24 sm:w-24';
  const iconSize =
    size === 'md'
      ? 'h-7 w-7 sm:h-9 sm:w-9'
      : 'h-9 w-9 sm:h-11 sm:w-11';

  return (
    <div className={`flex flex-col items-center justify-center gap-2 ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) playGreekAudio(audioId);
        }}
        aria-label={ariaLabel}
        className={`flex ${circleSize} items-center justify-center rounded-full border-[3px] transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-aegean-cobalt/40 ${
          disabled
            ? 'myth-locked-flat cursor-not-allowed opacity-55 shadow-none'
            : 'myth-tactile border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-[0_6px_0_#B45309] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_3px_0_#B45309]'
        }`}
      >
        <Play
          className={`${iconSize} translate-x-[2px] ${
            disabled
              ? 'fill-locked-text text-locked-text'
              : 'fill-aegean-navy text-aegean-navy'
          }`}
          strokeWidth={2.4}
          aria-hidden="true"
        />
      </button>
      {label ? (
        <span
          className={`text-[12.5px] font-black tracking-wide sm:text-[13px] ${
            disabled ? 'text-locked-text opacity-65' : 'text-aegean-navy-muted'
          }`}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
}
