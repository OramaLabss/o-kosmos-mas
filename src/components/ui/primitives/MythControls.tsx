import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Volume2 } from 'lucide-react';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../../core/greekAudioCatalog';
import { playGreekAudio, playTactileSfx } from '../../../services/mythAudio';

export type MythButtonVariant = 'cobalt' | 'gold' | 'olive' | 'white' | 'navy' | 'night' | 'danger';
export type MythButtonSize = 'kid' | 'portal' | 'sm';

export interface MythButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: MythButtonVariant;
  size?: MythButtonSize;
  icon?: ReactNode;
  audioId?: GreekAudioId;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<MythButtonVariant, string> = {
  cobalt: 'myth-btn-cobalt',
  gold: 'myth-btn-gold',
  olive: 'myth-btn-olive',
  white: 'myth-btn-white',
  navy: 'myth-btn-navy',
  night: 'myth-btn-night',
  danger: 'myth-btn-danger',
};

const SIZE_CLASSES: Record<MythButtonSize, string> = {
  kid: 'min-h-[56px] px-6 py-3 rounded-[18px] text-[17px] sm:text-[18px] font-extrabold gap-2.5',
  portal: 'min-h-[46px] px-5 py-2.5 rounded-[14px] text-[15px] font-extrabold gap-2',
  sm: 'min-h-[38px] px-3.5 py-1.5 rounded-[12px] text-[13.5px] font-extrabold gap-1.5',
};

export function MythButton({
  variant = 'cobalt',
  size = 'portal',
  icon,
  audioId,
  disabled,
  className = '',
  children,
  type = 'button',
  onClick,
  ...rest
}: MythButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={disabled ? 'true' : undefined}
      onClick={(e) => {
        if (!disabled) {
          if (audioId) {
            playGreekAudio(audioId);
          } else {
            playTactileSfx('pop');
          }
        }
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center leading-none ${
        disabled ? 'myth-locked-flat opacity-80' : `myth-tactile ${VARIANT_CLASSES[variant]}`
      } ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span>{children}</span>
    </button>
  );
}

export interface MythCardProps {
  interactive?: boolean;
  onClick?: () => void;
  audioId?: GreekAudioId;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
}

export function MythCard({
  interactive = false,
  onClick,
  audioId,
  className = '',
  children,
  ariaLabel,
}: MythCardProps) {
  if (interactive) {
    return (
      <button
        type="button"
        onClick={() => {
          if (audioId) {
            playGreekAudio(audioId);
          } else {
            playTactileSfx('pop');
          }
          onClick?.();
        }}
        aria-label={ariaLabel}
        className={`myth-tactile myth-card-clickable rounded-[22px] text-left ${className}`}
      >
        {children}
      </button>
    );
  }
  return <div className={`myth-panel-static rounded-[22px] ${className}`}>{children}</div>;
}

export type MythBadgeTone = 'cobalt' | 'olive' | 'gold' | 'locked' | 'night';

const BADGE_CLASSES: Record<MythBadgeTone, string> = {
  cobalt: 'bg-aegean-cobalt text-cycladic-white',
  olive: 'bg-olive-green text-cycladic-white',
  gold: 'bg-olympus-gold text-aegean-navy border-2 border-olympus-gold-border',
  locked: 'bg-locked-bg text-locked-text',
  night: 'bg-[#1E356B] text-[#FDE68A] border border-[#3B60A8]',
};

export function MythBadge({
  tone = 'cobalt',
  className = '',
  children,
}: {
  tone?: MythBadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-extrabold leading-tight ${BADGE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function MythToggle({
  checked,
  onChange,
  label,
  tone = 'cobalt',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  tone?: 'cobalt' | 'olive';
}) {
  const onBg =
    tone === 'olive'
      ? 'bg-olive-green shadow-[0_3px_0_#0D4221] border-olive-green'
      : 'bg-aegean-cobalt shadow-[0_3px_0_#072F63] border-aegean-cobalt';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        playTactileSfx('pop');
        onChange(!checked);
      }}
      className={`myth-tactile relative inline-flex h-[32px] w-[58px] shrink-0 items-center rounded-full border-2 p-0.5 ${
        checked ? onBg : 'border-[#94A3B8] bg-[#CBD5E1] shadow-[0_3px_0_#94A3B8]'
      }`}
    >
      <span
        className={`h-[22px] w-[22px] rounded-full bg-cycladic-white transition-transform ${
          checked ? 'translate-x-[26px]' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

/**
 * Bilingual text primitive:
 * - primary="el" (Child UI): Greek headline bold & prominent, crisp English helper below.
 * - primary="en" (Parent/Teacher Portals): English primary, Greek learning term right alongside.
 */
export function BilingualLabel({
  el,
  en,
  primary = 'el',
  dark = false,
  className = '',
  primaryClassName = '',
  secondaryClassName = '',
}: {
  el: string;
  en: string;
  primary?: 'el' | 'en';
  dark?: boolean;
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
}) {
  const mainText = primary === 'el' ? el : en;
  const subText = primary === 'el' ? en : el;
  const mainColor = dark ? 'text-moonlight-text' : 'text-aegean-navy';
  const subColor = dark ? 'text-moonlight-muted' : 'text-aegean-navy-muted';

  return (
    <span className={`inline-flex flex-col leading-tight ${className}`}>
      <span className={`font-black ${mainColor} ${primaryClassName}`}>{mainText}</span>
      <span className={`text-[12.5px] font-bold ${subColor} ${secondaryClassName}`}>{subText}</span>
    </span>
  );
}

/**
 * Clickable Greek Vocabulary Chip / Hotspot:
 * Plays the real Greek `.mp3` recording and shows a crisp bilingual pronunciation pill.
 */
export function GreekWordChip({
  audioId,
  dark = false,
  showPhonetic = false,
  className = '',
}: {
  audioId: GreekAudioId;
  dark?: boolean;
  showPhonetic?: boolean;
  className?: string;
}) {
  const [pulse, setPulse] = useState(false);
  const entry = GREEK_AUDIO_CATALOG[audioId];

  return (
    <button
      type="button"
      onClick={() => {
        playGreekAudio(audioId);
        setPulse(true);
        window.setTimeout(() => setPulse(false), 650);
      }}
      aria-label={`Listen to ${entry.el} (${entry.en}) in Greek`}
      className={`myth-tactile inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-left transition-transform ${
        dark
          ? 'myth-btn-night'
          : 'myth-btn-white'
      } ${pulse ? 'scale-105 ring-4 ring-olympus-gold' : ''} ${className}`}
    >
      <Volume2
        className={`h-4 w-4 shrink-0 ${dark ? 'text-olympus-gold' : 'text-aegean-cobalt'}`}
        aria-hidden="true"
      />
      <span className="text-[14px] font-black">{entry.el}</span>
      <span
        className={`text-[12.5px] font-bold ${
          dark ? 'text-moonlight-muted' : 'text-aegean-navy-muted'
        }`}
      >
        • {entry.en}
      </span>
      {showPhonetic && entry.phonetic ? (
        <span
          className={`hidden text-[11.5px] font-bold italic sm:inline ${
            dark ? 'text-[#FDE68A]' : 'text-aegean-cobalt'
          }`}
        >
          ({entry.phonetic})
        </span>
      ) : null}
    </button>
  );
}
