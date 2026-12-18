import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { GreekWearable, MythicCompanion } from '../../../core/types';
import { playGreekAudio } from '../../../services/mythAudio';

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
