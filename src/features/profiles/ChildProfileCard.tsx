import { Plus } from 'lucide-react';
import {
  BilingualLabel,
  MythBadge,
  getCompanionLabel,
  getCompanionLabelEl,
} from '../../components/ui/MythPrimitives';
import type { ChildProfile, GreekWearable, MythicCompanion } from '../../core/types';
import { playGreekAudio } from '../../services/mythAudio';

const COMPANION_PORTRAIT_FALLBACK: Record<MythicCompanion, string> = {
  athena_owl: '/images/mythiko/owl.png',
  baby_pegasus: '/images/mythiko/pegasus.png',
  aegean_dolphin: '/images/mythiko/dolphin.png',
  golden_griffin: '/images/mythiko/owl.png',
};

function getProfilePortraitSrc(
  name: string,
  wearable: GreekWearable,
  companion: MythicCompanion,
): string {
  const lower = name.toLowerCase();
  if (lower.includes('elena') || lower.includes('ελένη')) return '/images/mythiko/elena.png';
  if (lower.includes('nikos') || lower.includes('νίκος')) return '/images/mythiko/nikos.png';
  if (wearable === 'laurel_wreath') return '/images/mythiko/elena.png';
  if (wearable === 'hermes_cap') return '/images/mythiko/nikos.png';
  return COMPANION_PORTRAIT_FALLBACK[companion];
}

interface ChildProfileCardProps {
  child: ChildProfile;
  schoolLabel: string;
  onSelect: (childId: string) => void;
}

export function ChildProfileCard({ child, schoolLabel, onSelect }: ChildProfileCardProps) {
  const isSchoolLinked = Boolean(child.classroomId);
  const portraitSrc = getProfilePortraitSrc(child.displayName, child.wearable, child.companion);

  return (
    <button
      type="button"
      onClick={() => {
        playGreekAudio('ui_kalos_irthes');
        onSelect(child.id);
      }}
      aria-label={`Select ${child.displayName}`}
      className={`myth-tactile flex min-h-[268px] flex-col items-center justify-center gap-3.5 rounded-[28px] bg-cycladic-white p-6 text-center sm:min-h-[288px] ${
        isSchoolLinked
          ? 'border-[3px] border-aegean-cobalt shadow-[0_7px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[3px] active:shadow-[0_4px_0_#0B4F9C]'
          : 'border-[3px] border-olive-green shadow-[0_7px_0_#166534] hover:bg-[#F7FCF9] active:translate-y-[3px] active:shadow-[0_4px_0_#166534]'
      }`}
    >
      <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full bg-[#E8F4FD] sm:h-32 sm:w-32">
        <img
          src={portraitSrc}
          alt={`${child.displayName} (${getCompanionLabelEl(child.companion)} • ${getCompanionLabel(child.companion)})`}
          className="h-full w-full rounded-full object-cover"
          draggable={false}
        />
      </div>
      <div>
        <div className="text-[24px] font-black leading-tight text-aegean-navy sm:text-[26px]">
          {child.displayName}
        </div>
        <div className="mt-0.5 text-[13.5px] font-bold text-aegean-navy-muted">
          {getCompanionLabelEl(child.companion)} • {getCompanionLabel(child.companion)}
        </div>
      </div>
      <MythBadge tone={isSchoolLinked ? 'cobalt' : 'olive'}>
        {isSchoolLinked ? `Σχολείο • ${schoolLabel}` : 'Οικογένεια • Family'}
      </MythBadge>
    </button>
  );
}

interface AddChildProfileCardProps {
  onClick: () => void;
}

export function AddChildProfileCard({ onClick }: AddChildProfileCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Νέο Παιδί (Add Another Child)"
      className="myth-tactile flex min-h-[268px] flex-col items-center justify-center gap-4 rounded-[28px] border-[3px] border-dashed border-olympus-gold-border bg-cycladic-white p-6 text-center shadow-[0_7px_0_#D97706] hover:bg-olympus-cream active:translate-y-[3px] active:shadow-[0_4px_0_#D97706] sm:min-h-[288px]"
    >
      <span className="flex h-24 w-24 items-center justify-center rounded-full border-[2.5px] border-[#FCD34D] bg-[#FEF3C7] text-aegean-navy sm:h-28 sm:w-28">
        <Plus className="h-11 w-11 stroke-[3]" aria-hidden="true" />
      </span>
      <BilingualLabel
        el="+ Νέο Παιδί"
        en="Add Another Child"
        primary="el"
        className="items-center text-center"
        primaryClassName="text-[22px] sm:text-[24px]"
        secondaryClassName="mt-1 text-[13.5px]"
      />
    </button>
  );
}
