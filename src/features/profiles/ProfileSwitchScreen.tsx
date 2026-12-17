import { useEffect, useState, type FormEvent } from 'react';
import { Lock, LogOut, Plus, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LegalFooter } from '../../components/ui/LegalFooter';
import {
  BilingualLabel,
  GreekWordChip,
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
  ParentGateModal,
  getCompanionLabel,
  getCompanionLabelEl,
} from '../../components/ui/MythPrimitives';
import { SchoolBrandPill } from '../../components/ui/SchoolBrandBadge';
import type { GreekWearable, MythicCompanion } from '../../core/types';
import { playGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type GateTarget = 'parent' | 'add-child' | null;

const WEARABLE_OPTIONS: { id: GreekWearable; label: string; labelEl: string; emoji: string }[] = [
  { id: 'laurel_wreath', label: 'Laurel Wreath', labelEl: 'Δάφνινο Στεφάνι', emoji: '🌿' },
  { id: 'hermes_cap', label: 'Hermes Cap', labelEl: 'Καπέλο Ερμή', emoji: '🪽' },
  { id: 'sun_crown', label: 'Helios Crown', labelEl: 'Στέμμα Ήλιου', emoji: '☀️' },
  { id: 'aegean_cap', label: 'Aegean Sailor', labelEl: 'Ναύτης Αιγαίου', emoji: '⛵' },
];

const COMPANION_OPTIONS: { id: MythicCompanion; label: string; labelEl: string; emoji: string }[] = [
  { id: 'athena_owl', label: 'Athena Owl', labelEl: 'Κουκουβάγια', emoji: '🦉' },
  { id: 'baby_pegasus', label: 'Baby Pegasus', labelEl: 'Πήγασος', emoji: '🦄' },
  { id: 'aegean_dolphin', label: 'Aegean Dolphin', labelEl: 'Δελφίνι', emoji: '🐬' },
  { id: 'golden_griffin', label: 'Golden Owl', labelEl: 'Κουκουβάγια', emoji: '🦅' },
];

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
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);
  const classroom = usePlatformStore((s) => s.classroom);
  const hasLinkedSchool = Boolean(classroom && children.some((c) => Boolean(c.classroomId)));
  const pendingInviteCode = usePlatformStore((s) => s.pendingInviteCode);
  const selectChild = usePlatformStore((s) => s.selectChild);
  const addChild = usePlatformStore((s) => s.addChild);
  const unlockParentGate = usePlatformStore((s) => s.unlockParentGate);
  const signOutAndReset = usePlatformStore((s) => s.signOutAndReset);

  const [gateTarget, setGateTarget] = useState<GateTarget>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Zero-child first explorer setup form state
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState(6);
  const [childWearable, setChildWearable] = useState<GreekWearable>('laurel_wreath');
  const [childCompanion, setChildCompanion] = useState<MythicCompanion>('athena_owl');
  const [classCodeInput, setClassCodeInput] = useState(pendingInviteCode ?? '');
  const [codeTouched, setCodeTouched] = useState(false);
  const [creatingFirstChild, setCreatingFirstChild] = useState(false);

  useEffect(() => {
    if (!codeTouched && pendingInviteCode) {
      setClassCodeInput(pendingInviteCode);
    }
  }, [pendingInviteCode, codeTouched]);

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

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAndReset();
      navigate('/welcome', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const handleFirstChildSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (creatingFirstChild) return;
    setCreatingFirstChild(true);
    try {
      const submittedCode = classCodeInput.trim().toUpperCase();
      const res = await addChild({
        displayName: childName,
        age: childAge,
        wearable: childWearable,
        companion: childCompanion,
        classCode: submittedCode,
      });

      if (!res.ok) {
        showToast({
          message: 'Could not add explorer',
          subMessage: res.error ?? 'Please check the explorer name and try again.',
          tone: 'danger',
        });
        return;
      }

      const clean = childName.trim();
      setChildName('');
      setClassCodeInput('');
      setCodeTouched(false);

      if (res.linkedToClass) {
        const syncedClass = usePlatformStore.getState().classroom;
        showToast({
          message: `Welcome, ${clean}!`,
          subMessage: syncedClass
            ? `Linked to ${syncedClass.schoolName} • ${syncedClass.className}.`
            : 'Explorer profile created and linked to your school classroom!',
          tone: 'olive',
        });
      } else if (submittedCode) {
        showToast({
          message: `${clean} added in Family Self-Paced Mode`,
          subMessage:
            res.error ??
            `Code "${submittedCode}" could not be matched — you can link it anytime in Parent Corner.`,
          tone: 'gold',
        });
      } else {
        showToast({
          message: `Welcome, ${clean}!`,
          subMessage: 'Explorer profile ready in Family Self-Paced Mode.',
          tone: 'olive',
        });
      }
    } finally {
      setCreatingFirstChild(false);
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
        <div className="flex w-full items-center justify-between gap-3">
          <span className="hidden w-[110px] shrink-0 sm:inline-block" aria-hidden="true" />
          <div className="flex min-w-0 flex-wrap items-center justify-center gap-2.5">
            <div className="inline-flex items-center rounded-full border-[3px] border-aegean-cobalt bg-cycladic-white px-5 py-1.5 shadow-[0_4px_0_#0B4F9C]">
              <MythCrest clickable primary="el" />
            </div>
            {hasLinkedSchool && classroom ? (
              <SchoolBrandPill
                schoolName={classroom.schoolName}
                logoUrl={classroom.schoolLogoUrl}
                subtitle={classroom.className}
                className="hidden md:inline-flex"
              />
            ) : null}
          </div>
          <div className="flex w-auto shrink-0 items-center justify-end gap-2">
            {isPlatformAdmin ? (
              <MythButton
                variant="gold"
                size="sm"
                icon={<ShieldCheck className="h-4 w-4" />}
                onClick={() => navigate('/admin')}
              >
                Admin
              </MythButton>
            ) : null}
            <MythButton
              variant="white"
              size="sm"
              disabled={signingOut}
              icon={<LogOut className="h-4 w-4" />}
              onClick={() => void handleSignOut()}
            >
              {signingOut ? 'Signing Out...' : 'Sign Out'}
            </MythButton>
          </div>
        </div>
        {hasLinkedSchool && classroom ? (
          <div className="mt-2.5 flex w-full justify-center md:hidden">
            <SchoolBrandPill
              schoolName={classroom.schoolName}
              logoUrl={classroom.schoolLogoUrl}
              subtitle={classroom.className}
            />
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:mt-5">
          <h1 className="text-[26px] font-black leading-[1.12] tracking-tight text-aegean-navy sm:text-[38px]">
            {children.length === 0 ? 'Καλώς ήρθατε στο Μυθικό Χωριό!' : 'Ποιος εξερευνά σήμερα;'}
          </h1>
          <button
            type="button"
            onClick={() => playGreekAudio(children.length === 0 ? 'ui_kalos_irthes' : 'ui_poios_paizei')}
            aria-label={
              children.length === 0
                ? 'Listen to Καλώς ήρθατε (Welcome) in Greek'
                : "Listen to Ποιος εξερευνά σήμερα; (Who's Exploring Today?) in Greek"
            }
            className="myth-tactile myth-btn-white flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          >
            <Volume2 className="h-5 w-5 stroke-[2.5] text-aegean-cobalt" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1.5 text-[14.5px] font-bold text-aegean-navy-muted sm:text-[17px]">
          {children.length === 0
            ? 'Create your first explorer profile to begin the Greek Odyssey.'
            : "Who's Exploring Today? • Tap your explorer card to step into Mythiko Chorio."}
        </p>
      </header>

      {/* Scrollable Middle Content */}
      <main className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto px-4 py-4 sm:px-8">
        <div className="mx-auto flex min-h-full w-full max-w-[980px] flex-col items-center justify-center">
          {children.length === 0 ? (
            /* Zero-Child First Explorer Setup Card */
            <MythCard interactive={false} className="w-full max-w-[680px] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-olympus-gold-dark" />
                    <span className="text-xs font-black uppercase tracking-wider text-aegean-cobalt">
                      Family Setup • Οικογένεια
                    </span>
                  </div>
                  <h2 className="mt-1 text-[21px] font-black text-aegean-navy sm:text-[25px]">
                    Πρόσθεσε τον πρώτο σου εξερευνητή • Add Your First Explorer
                  </h2>
                  <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                    Pick a Greek wearable and mythic companion. You can also connect a teacher&apos;s Class or Invite Code right away.
                  </p>
                </div>
                {pendingInviteCode ? (
                  <MythBadge tone="olive">Invite code ready: {pendingInviteCode}</MythBadge>
                ) : null}
              </div>

              <form
                onSubmit={(e) => void handleFirstChildSubmit(e)}
                className="mt-5 flex flex-col gap-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="first-explorer-name"
                      className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      Explorer Name
                    </label>
                    <input
                      id="first-explorer-name"
                      type="text"
                      required
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="e.g. Sophia"
                      className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="first-explorer-age"
                      className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      Age (4–12)
                    </label>
                    <select
                      id="first-explorer-age"
                      value={childAge}
                      onChange={(e) => setChildAge(Number(e.target.value))}
                      className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[15px] font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    >
                      {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((age) => (
                        <option key={age} value={age}>
                          {age} years
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                    Mythic Companion
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {COMPANION_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setChildCompanion(opt.id)}
                        className={`myth-tactile flex min-h-[46px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
                          childCompanion === opt.id ? 'myth-btn-gold' : 'myth-btn-white'
                        }`}
                      >
                        <span aria-hidden="true">{opt.emoji}</span>
                        <span className="flex flex-col text-left leading-tight">
                          <span>{opt.label}</span>
                          <span className="text-[11px] opacity-85">{opt.labelEl}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                    Greek Wearable
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {WEARABLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setChildWearable(opt.id)}
                        className={`myth-tactile flex min-h-[46px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
                          childWearable === opt.id ? 'myth-btn-cobalt' : 'myth-btn-white'
                        }`}
                      >
                        <span aria-hidden="true">{opt.emoji}</span>
                        <span className="flex flex-col text-left leading-tight">
                          <span>{opt.label}</span>
                          <span className="text-[11px] opacity-85">{opt.labelEl}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="first-explorer-code"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                  >
                    School Class or Invite Code (Optional)
                  </label>
                  <input
                    id="first-explorer-code"
                    type="text"
                    value={classCodeInput}
                    onChange={(e) => {
                      setCodeTouched(true);
                      setClassCodeInput(e.target.value.toUpperCase());
                    }}
                    placeholder="Leave blank for Family Mode, or e.g. MYT-4821 / INV-9K2P"
                    className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-black uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                  />
                </div>

                <MythButton
                  type="submit"
                  variant="olive"
                  size="kid"
                  disabled={creatingFirstChild}
                  icon={<Plus className="h-5 w-5" />}
                  className="mt-1 w-full"
                >
                  {creatingFirstChild ? 'Creating Explorer...' : 'Create First Explorer'}
                </MythButton>
              </form>
            </MythCard>
          ) : (
            /* Responsive Child Profile Grid */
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
                const schoolLabel =
                  classroom?.className ?? classroom?.schoolName ?? 'School Classroom';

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
                      {isSchoolLinked ? `Σχολείο • ${schoolLabel}` : 'Οικογένεια • Family'}
                    </MythBadge>
                  </button>
                );
              })}

              {/* + Νέο Παιδί Dashed Gold Card */}
              <button
                type="button"
                onClick={() => setGateTarget('add-child')}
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
            </section>
          )}
          <LegalFooter className="mt-8 w-full" />
        </div>
      </main>

      {/* Pinned Bottom Interactive Greek Word Strip (shown once child profiles exist) + Parent Actions */}
      <footer className="relative shrink-0 z-30 w-full border-t-2 border-aegean-border/60 bg-cycladic-white/90 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-8">
        <div
          className={`mx-auto flex w-full max-w-[1344px] flex-col items-center gap-3 lg:flex-row ${
            children.length > 0 ? 'justify-between' : 'justify-center'
          }`}
        >
          {/* Interactive Greek Word Chips — only shown on the kid profile picker, not during first-time parent setup */}
          {children.length > 0 ? (
            <div
              aria-label="Greek words to listen"
              className="myth-panel-static flex flex-wrap items-center justify-center gap-2 rounded-full bg-cycladic-white/95 px-4 py-2 backdrop-blur-xs"
            >
              <span className="px-1 text-[12.5px] font-black text-aegean-cobalt">
                Πάτα &amp; Άκου:
              </span>
              <GreekWordChip audioId="word_ilios" showPhonetic />
              <GreekWordChip audioId="word_thalassa" showPhonetic />
              <GreekWordChip audioId="word_spiti" showPhonetic />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-3">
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
        title={gateTarget === 'add-child' ? 'Add Child • Parent Gate' : 'Parent Corner Gate'}
        onSuccess={handleGateSuccess}
        onClose={() => setGateTarget(null)}
      />
    </div>
  );
}
