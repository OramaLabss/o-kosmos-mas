import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Lock, Volume2, X } from 'lucide-react';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import type { GreekWearable, MythicCompanion } from '../../core/types';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';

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

const WEARABLE_META: Record<
  GreekWearable,
  { label: string; labelEl: string; ring: string; audioId: GreekAudioId }
> = {
  laurel_wreath: {
    label: 'Laurel Wreath',
    labelEl: 'Δάφνινο Στεφάνι',
    ring: 'border-aegean-cobalt bg-[#E6F4FE]',
    audioId: 'word_stefani',
  },
  hermes_cap: {
    label: 'Hermes Cap',
    labelEl: 'Καπέλο Ερμή',
    ring: 'border-olive-green bg-olive-tint',
    audioId: 'word_pigasos',
  },
  sun_crown: {
    label: 'Helios Crown',
    labelEl: 'Στέμμα Ήλιου',
    ring: 'border-olympus-gold-border bg-olympus-cream',
    audioId: 'word_ilios',
  },
  aegean_cap: {
    label: 'Aegean Sailor',
    labelEl: 'Ναύτης Αιγαίου',
    ring: 'border-aegean-cobalt bg-[#E6F4FE]',
    audioId: 'word_karavi',
  },
};

const COMPANION_META: Record<
  MythicCompanion,
  { label: string; labelEl: string; imgSrc: string; audioId: GreekAudioId }
> = {
  athena_owl: {
    label: 'Athena Owl',
    labelEl: 'Κουκουβάγια',
    imgSrc: '/images/mythiko/owl.png',
    audioId: 'word_koukouvagia',
  },
  baby_pegasus: {
    label: 'Baby Pegasus',
    labelEl: 'Πήγασος',
    imgSrc: '/images/mythiko/pegasus.png',
    audioId: 'word_pigasos',
  },
  aegean_dolphin: {
    label: 'Aegean Dolphin',
    labelEl: 'Δελφίνι',
    imgSrc: '/images/mythiko/dolphin.png',
    audioId: 'word_delfini',
  },
  golden_griffin: {
    label: 'Golden Owl',
    labelEl: 'Κουκουβάγια',
    imgSrc: '/images/mythiko/owl.png',
    audioId: 'word_koukouvagia',
  },
};

export function getWearableLabel(wearable: GreekWearable): string {
  return WEARABLE_META[wearable].label;
}

export function getCompanionLabel(companion: MythicCompanion): string {
  return COMPANION_META[companion].label;
}

export function getCompanionLabelEl(companion: MythicCompanion): string {
  return COMPANION_META[companion].labelEl;
}

function getAvatarImageSrc(name: string, wearable: GreekWearable, companion: MythicCompanion): string {
  const lower = name.toLowerCase();
  if (lower.includes('elena') || lower.includes('ελένη')) return '/images/mythiko/elena.png';
  if (lower.includes('nikos') || lower.includes('νίκος')) return '/images/mythiko/nikos.png';
  if (wearable === 'laurel_wreath') return '/images/mythiko/elena.png';
  if (wearable === 'hermes_cap') return '/images/mythiko/nikos.png';
  return COMPANION_META[companion].imgSrc;
}

export function MythAvatar({
  name,
  wearable,
  companion,
  size = 'md',
  preferCompanionArt = false,
}: {
  name: string;
  wearable: GreekWearable;
  companion: MythicCompanion;
  size?: 'sm' | 'md' | 'lg';
  preferCompanionArt?: boolean;
}) {
  const w = WEARABLE_META[wearable];
  const c = COMPANION_META[companion];
  const imgSrc = preferCompanionArt ? c.imgSrc : getAvatarImageSrc(name, wearable, companion);

  const dims =
    size === 'lg' ? 'h-24 w-24' : size === 'sm' ? 'h-11 w-11' : 'h-16 w-16';
  const badgeDims =
    size === 'lg'
      ? 'h-9 w-9 -bottom-1 -right-1'
      : size === 'sm'
        ? 'h-5 w-5 -bottom-0.5 -right-0.5'
        : 'h-7 w-7 -bottom-1 -right-1';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full border-[3px] ${w.ring} ${dims}`}
      aria-label={`${name} (${w.labelEl} • ${c.labelEl})`}
    >
      <img
        src={imgSrc}
        alt={name}
        className="h-full w-full rounded-full object-cover"
        draggable={false}
      />
      {!preferCompanionArt ? (
        <span
          className={`absolute overflow-hidden rounded-full border-2 border-cycladic-white bg-olympus-cream shadow-sm ${badgeDims}`}
        >
          <img
            src={c.imgSrc}
            alt={c.label}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </span>
      ) : null}
    </div>
  );
}

export function MythCrest({
  dark = false,
  primary = 'el',
  clickable = false,
}: {
  dark?: boolean;
  primary?: 'el' | 'en';
  clickable?: boolean;
}) {
  const inner = (
    <div className="inline-flex items-center gap-2.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-olympus-gold bg-cycladic-white p-1">
        <img
          src="/images/mythiko/temple_crest.png"
          alt="Mythiko Chorio temple crest"
          className="h-full w-full object-contain"
          draggable={false}
        />
      </div>
      <div className="leading-tight text-left">
        <div
          className={`text-[18px] font-black tracking-tight ${
            dark ? 'text-cycladic-white' : 'text-aegean-navy'
          }`}
        >
          {primary === 'el' ? 'Μυθικό Χωριό' : 'Mythiko Chorio'}
        </div>
        <div
          className={`text-[11.5px] font-extrabold tracking-wide ${
            dark ? 'text-olympus-gold' : 'text-aegean-cobalt'
          }`}
        >
          {primary === 'el' ? 'Mythiko Chorio' : 'Μυθικό Χωριό'}
        </div>
      </div>
    </div>
  );

  if (clickable) {
    return (
      <button
        type="button"
        onClick={() => playGreekAudio('ui_mythiko_chorio')}
        className="myth-tactile rounded-2xl focus-visible:outline-olympus-gold"
        aria-label="Hear Mythiko Chorio in Greek"
      >
        {inner}
      </button>
    );
  }
  return inner;
}

/**
 * Standardized Mythiko Chorio Modal overlay with consistent backdrop blur,
 * Escape-to-close, click-outside-to-close, and smooth entrance animation.
 */
export function MythModal({
  open,
  onClose,
  ariaLabelledBy,
  maxWidthClass = 'max-w-md',
  panelClassName = '',
  children,
}: {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  maxWidthClass?: string;
  panelClassName?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="myth-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-aegean-navy/55 p-4 backdrop-blur-md sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`myth-modal-panel myth-panel-static max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] p-6 shadow-2xl sm:rounded-[28px] ${maxWidthClass} ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );
}

export function ParentGateModal({
  open,
  expectedPin: _expectedPin,
  title = 'Parent Corner Gate',
  onSuccess,
  onClose,
}: {
  open: boolean;
  expectedPin?: string;
  title?: string;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const parentPinSet = usePlatformStore((s) => s.parentPinSet);
  const verifyParentPin = usePlatformStore((s) => s.verifyParentPin);
  const setParentPin = usePlatformStore((s) => s.setParentPin);
  const refreshParentPinStatus = usePlatformStore((s) => s.refreshParentPinStatus);

  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isSetupMode = parentPinSet === false;

  useEffect(() => {
    if (open) {
      if (parentPinSet === null) {
        void refreshParentPinStatus();
      }
    } else {
      setPin('');
      setFirstPin(null);
      setError(null);
      setBusy(false);
    }
  }, [open, parentPinSet, refreshParentPinStatus]);

  const resetState = () => {
    setPin('');
    setFirstPin(null);
    setError(null);
    setBusy(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleDigit = async (digit: string) => {
    if (busy || pin.length >= 4) return;
    setError(null);
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    if (next.length < 4) return;

    if (isSetupMode) {
      if (firstPin === null) {
        setFirstPin(next);
        setPin('');
        return;
      }
      if (next !== firstPin) {
        setError("PINs didn't match. Please try again.");
        setFirstPin(null);
        setPin('');
        return;
      }
      setBusy(true);
      try {
        const res = await setParentPin(next);
        if (res.ok) {
          resetState();
          onSuccess();
        } else {
          setError(res.error || 'Could not save Parent PIN. Please try again.');
          setFirstPin(null);
          setPin('');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      const res = await verifyParentPin(next);
      if (res.ok) {
        resetState();
        onSuccess();
      } else {
        const baseError = res.error || 'Incorrect PIN. Please try again.';
        const showAttempts =
          typeof res.attemptsRemaining === 'number' &&
          res.attemptsRemaining > 0 &&
          !baseError.toLowerCase().includes('attempt');
        setError(
          showAttempts
            ? `${baseError} (${res.attemptsRemaining} ${res.attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining)`
            : baseError,
        );
        setPin('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleClear = () => {
    if (busy) return;
    setPin('');
    setError(null);
  };

  const handleBackspace = () => {
    if (busy) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const subtitle = isSetupMode
    ? firstPin === null
      ? 'Create Your 4-Digit Parent PIN • Δημιούργησε PIN'
      : 'Confirm Your 4-Digit PIN'
    : 'Enter your 4-digit Parent PIN to continue.';

  return (
    <MythModal open={open} onClose={handleClose} ariaLabelledBy="parent-gate-title" maxWidthClass="max-w-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-aegean-navy text-cycladic-white">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h2 id="parent-gate-title" className="text-xl font-black text-aegean-navy">
              {title}
            </h2>
            <p className="text-xs font-bold text-aegean-navy-muted">Γωνιά Γονέων</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close parent gate"
          className="myth-tactile myth-btn-white flex h-10 w-10 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="mt-3 text-sm font-bold text-aegean-navy-muted">{subtitle}</p>

      <div className="mt-4 flex justify-center gap-3" aria-label={`Entered ${pin.length} of 4 digits`}>
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-xl font-black ${
              idx < pin.length
                ? 'border-aegean-cobalt bg-aegean-cobalt text-cycladic-white'
                : 'border-aegean-border bg-aegean-mist text-aegean-navy-muted'
            }`}
          >
            {idx < pin.length ? '•' : ''}
          </div>
        ))}
      </div>

      <div className="mt-3 min-h-[20px] text-center">
        {error ? (
          <p role="alert" className="text-sm font-extrabold text-danger">
            {error}
          </p>
        ) : busy ? (
          <p className="text-sm font-bold text-aegean-navy-muted">Checking PIN...</p>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <MythButton key={d} variant="white" size="portal" disabled={busy} onClick={() => void handleDigit(d)}>
            {d}
          </MythButton>
        ))}
        <MythButton variant="white" size="portal" disabled={busy} onClick={handleClear}>
          Clear
        </MythButton>
        <MythButton variant="white" size="portal" disabled={busy} onClick={() => void handleDigit('0')}>
          0
        </MythButton>
        <MythButton variant="white" size="portal" disabled={busy} aria-label="Backspace" onClick={handleBackspace}>
          ⌫
        </MythButton>
      </div>
    </MythModal>
  );
}
