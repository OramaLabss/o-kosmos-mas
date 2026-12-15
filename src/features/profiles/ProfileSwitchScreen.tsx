import { useState } from 'react';
import { Compass, GraduationCap, Lock, Plus, Volume2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  BilingualLabel,
  GreekWordChip,
  MythBadge,
  MythButton,
  MythCrest,
  ParentGateModal,
  getCompanionLabel,
  getCompanionLabelEl,
} from '../../components/ui/MythPrimitives';
import { OnboardingWizardModal } from '../../components/ui/OnboardingWizardModal';
import type { GreekWearable, MythicCompanion } from '../../core/types';
import { playGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';

type GateTarget = 'parent' | 'add-child' | null;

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

export function ProfileSwitchScreen() {
  const navigate = useNavigate();
  const children = usePlatformStore((s) => s.children);
  const classroom = usePlatformStore((s) => s.classroom);
  const family = usePlatformStore((s) => s.family);
  const selectChild = usePlatformStore((s) => s.selectChild);
  const unlockParentGate = usePlatformStore((s) => s.unlockParentGate);

  const [gateTarget, setGateTarget] = useState<GateTarget>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const handleSelectChild = (childId: string) => {
    selectChild(childId);
    navigate('/kid/home');
  };

  const handleGateSuccess = () => {
    const target = gateTarget;
    setGateTarget(null);
    unlockParentGate();
    if (target === 'add-child') {
      navigate('/parent?tab=children');
    } else {
      navigate('/parent');
    }
  };

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-[#E8F4FD] via-[#F2F9FF] to-[#D6ECFC]">
      {/* Sunlit Aegean sky clouds & subtle twinkling 4-point stars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="xMidYMin slice"
          className="h-[300px] w-full sm:h-[380px]"
        >
          {/* Soft puffy white clouds */}
          <path
            d="M120,108 C120,94 132,84 146,86 C154,68 176,60 194,70 C206,62 224,66 230,80 C244,82 254,94 252,108 Z"
            fill="#FFFFFF"
            opacity="0.92"
          />
          <path
            d="M-18,220 C-18,200 0,186 20,188 C32,164 64,158 84,174 C98,168 118,176 124,192 C142,194 154,208 152,222 Z"
            fill="#FFFFFF"
            opacity="0.95"
          />
          <path
            d="M1135,126 C1135,113 1146,104 1159,106 C1168,88 1192,82 1208,94 C1220,88 1236,94 1242,108 C1255,110 1264,120 1262,132 Z"
            fill="#FFFFFF"
            opacity="0.9"
          />
          <path
            d="M1282,216 C1282,196 1300,182 1320,184 C1334,158 1370,152 1392,170 C1408,162 1430,170 1438,188 C1454,192 1462,206 1460,220 Z"
            fill="#FFFFFF"
            opacity="0.95"
          />

          {/* Subtle twinkling golden 4-point stars */}
          <g fill="#FBBF24" opacity="0.72">
            <path d="M350,74 L354,84 L364,88 L354,92 L350,102 L346,92 L336,88 L346,84 Z" />
            <path d="M1040,66 L1043,74 L1051,77 L1043,80 L1040,88 L1037,80 L1029,77 L1037,74 Z" />
            <path d="M268,158 L270.5,164.5 L277,167 L270.5,169.5 L268,176 L265.5,169.5 L259,167 L265.5,164.5 Z" />
            <path d="M1110,188 L1112.5,194.5 L1119,197 L1112.5,199.5 L1110,206 L1107.5,199.5 L1101,197 L1107.5,194.5 Z" />
          </g>
        </svg>
      </div>

      {/* Illustrated Santorini blue-domed village in bottom-left */}
      <img
        src="/images/mythiko/scene_santorini_corner.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 left-0 z-0 w-[260px] object-contain sm:w-[360px] lg:w-[440px]"
      />

      {/* Pinned Top Header */}
      <header className="relative shrink-0 z-30 mx-auto flex w-full max-w-[1344px] flex-col items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 text-center sm:px-8">
        <div className="inline-flex items-center rounded-full border-[3px] border-aegean-cobalt bg-cycladic-white px-5 py-1.5 shadow-[0_4px_0_#0B4F9C]">
          <MythCrest clickable primary="el" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:mt-5">
          <h1 className="text-[26px] font-black leading-[1.12] tracking-tight text-aegean-navy sm:text-[38px]">
            Ποιος εξερευνά σήμερα;
          </h1>
          <button
            type="button"
            onClick={() => playGreekAudio('ui_poios_paizei')}
            aria-label="Listen to Ποιος εξερευνά σήμερα; (Who's Exploring Today?) in Greek"
            className="myth-tactile myth-btn-white flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          >
            <Volume2 className="h-5 w-5 stroke-[2.5] text-aegean-cobalt" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1.5 text-[14.5px] font-bold text-aegean-navy-muted sm:text-[17px]">
          Who&apos;s Exploring Today? • Tap your explorer card to step into Mythiko Chorio.
        </p>
      </header>

      {/* Scrollable Middle Content */}
      <main className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto px-4 py-4 sm:px-8">
        <div className="mx-auto flex min-h-full w-full max-w-[980px] items-center">
          {/* Responsive Child Profile Grid */}
          <section
            aria-label="Explorer profiles"
            className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
          {children.map((child) => {
            const isSchoolLinked = Boolean(child.classroomId);
            const portraitSrc = getProfilePortraitSrc(
              child.displayName,
              child.wearable,
              child.companion,
            );

            return (
              <button
                key={child.id}
                type="button"
                onClick={() => {
                  playGreekAudio('ui_kalos_irthes');
                  handleSelectChild(child.id);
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
                  {isSchoolLinked ? `Σχολείο • ${classroom.className}` : 'Οικογένεια • Family'}
                </MythBadge>
              </button>
            );
          })}

          {/* + Νέο Παιδί Dashed Gold Card */}
          <button
            type="button"
            onClick={() => setGateTarget('add-child')}
            aria-label="Νέο Παιδί (Add Child)"
            className="myth-tactile flex min-h-[268px] flex-col items-center justify-center gap-4 rounded-[28px] border-[3px] border-dashed border-olympus-gold-border bg-cycladic-white p-6 text-center shadow-[0_7px_0_#D97706] hover:bg-olympus-cream active:translate-y-[3px] active:shadow-[0_4px_0_#D97706] sm:min-h-[288px]"
          >
            <span className="flex h-24 w-24 items-center justify-center rounded-full border-[2.5px] border-[#FCD34D] bg-[#FEF3C7] text-aegean-navy sm:h-28 sm:w-28">
              <Plus className="h-11 w-11 stroke-[3]" aria-hidden="true" />
            </span>
            <BilingualLabel
              el="+ Νέο Παιδί"
              en="Add Child • Parent setup"
              primary="el"
              className="items-center text-center"
              primaryClassName="text-[22px] sm:text-[24px]"
              secondaryClassName="mt-1 text-[13.5px]"
            />
          </button>
          </section>
        </div>
      </main>

      {/* Pinned Bottom Interactive Greek Word Strip + Portal Actions */}
      <footer className="relative shrink-0 z-30 w-full border-t-2 border-aegean-border/60 bg-cycladic-white/90 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-8">
        <div className="mx-auto flex w-full max-w-[1344px] flex-col items-center justify-between gap-3 lg:flex-row">
          {/* Interactive Greek Word Chips */}
          <div
            aria-label="Greek words to listen"
            className="myth-panel-static flex flex-wrap items-center justify-center gap-2 rounded-full bg-cycladic-white/95 px-4 py-2 backdrop-blur-xs"
          >
            <span className="px-1 text-[12.5px] font-black text-aegean-cobalt">
              Πάτα & Άκου:
            </span>
            <GreekWordChip audioId="word_ilios" showPhonetic />
            <GreekWordChip audioId="word_thalassa" showPhonetic />
            <GreekWordChip audioId="word_spiti" showPhonetic />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <MythButton
              variant="gold"
              size="portal"
              icon={<Compass className="h-5 w-5 stroke-[2.4]" />}
              onClick={() => setWizardOpen(true)}
              className="min-h-[48px]"
            >
              Οδηγός • Guided Setup
            </MythButton>
            <MythButton
              variant="white"
              size="portal"
              icon={<GraduationCap className="h-5 w-5 stroke-[2.4]" />}
              onClick={() => navigate('/teacher')}
              className="min-h-[48px]"
            >
              Teacher Portal (Δάσκαλοι)
            </MythButton>
            <MythButton
              variant="navy"
              size="kid"
              icon={<Lock className="h-5 w-5 stroke-[2.5]" />}
              onClick={() => setGateTarget('parent')}
            >
              Parent Corner (Γονείς)
            </MythButton>
          </div>
        </div>
      </footer>

      <ParentGateModal
        open={gateTarget !== null}
        expectedPin={family.parentPin}
        title={gateTarget === 'add-child' ? 'Add Child • Parent Gate' : 'Parent Corner Gate'}
        onSuccess={handleGateSuccess}
        onClose={() => setGateTarget(null)}
      />

      <OnboardingWizardModal open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
}
