import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Copy,
  GraduationCap,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { GreekWearable, MythicCompanion } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';
import { signInWithEmail, signUpAdultAccount } from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { MythBadge, MythButton, MythCard, MythModal } from './MythPrimitives';

export interface OnboardingWizardModalProps {
  open: boolean;
  onClose: () => void;
  initialRole?: 'parent' | 'teacher';
}

type WizardStep = 1 | 2 | 3;

const COMPANION_OPTIONS: { id: MythicCompanion; label: string; labelEl: string; emoji: string }[] = [
  { id: 'athena_owl', label: 'Athena Owl', labelEl: 'Κουκουβάγια', emoji: '🦉' },
  { id: 'baby_pegasus', label: 'Baby Pegasus', labelEl: 'Πήγασος', emoji: '🦄' },
  { id: 'aegean_dolphin', label: 'Aegean Dolphin', labelEl: 'Δελφίνι', emoji: '🐬' },
  { id: 'golden_griffin', label: 'Golden Griffin', labelEl: 'Χρυσός Γρύπας', emoji: '🦅' },
];

const WEARABLE_OPTIONS: { id: GreekWearable; label: string; labelEl: string; emoji: string }[] = [
  { id: 'laurel_wreath', label: 'Laurel Wreath', labelEl: 'Δάφνινο Στεφάνι', emoji: '🌿' },
  { id: 'hermes_cap', label: 'Hermes Cap', labelEl: 'Καπέλο Ερμή', emoji: '🪽' },
  { id: 'sun_crown', label: 'Sun Crown', labelEl: 'Στέμμα Ήλιου', emoji: '☀️' },
  { id: 'aegean_cap', label: 'Aegean Cap', labelEl: 'Ναύτης Αιγαίου', emoji: '⛵' },
];

export function OnboardingWizardModal({
  open,
  onClose,
  initialRole,
}: OnboardingWizardModalProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const authUser = usePlatformStore((s) => s.authUser);
  const family = usePlatformStore((s) => s.family);
  const classroom = usePlatformStore((s) => s.classroom);
  const setAuthSession = usePlatformStore((s) => s.setAuthSession);
  const addChild = usePlatformStore((s) => s.addChild);
  const createTeacherClassroom = usePlatformStore((s) => s.createTeacherClassroom);

  const [step, setStep] = useState<WizardStep>(initialRole ? 2 : 1);
  const [role, setRole] = useState<'parent' | 'teacher'>(initialRole ?? 'parent');

  // Step 2: EU Account & GDPR-K
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gdprAccepted, setGdprAccepted] = useState(true);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Step 3A: Parent Child Profile
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState(6);
  const [childCompanion, setChildCompanion] = useState<MythicCompanion>('athena_owl');
  const [childWearable, setChildWearable] = useState<GreekWearable>('laurel_wreath');
  const [childClassCode, setChildClassCode] = useState('');

  // Step 3B: Teacher Classroom
  const [schoolName, setSchoolName] = useState(classroom.schoolName || 'Oakwood Primary');
  const [className, setClassName] = useState(classroom.className || 'Year 2');
  const [teacherName, setTeacherName] = useState(classroom.teacherDisplayName || 'Ms. Patel');
  const [creatingClass, setCreatingClass] = useState(false);
  const [createdClassCode, setCreatedClassCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!open) return;
    const nextRole = initialRole ?? 'parent';
    setRole(nextRole);
    setStep(initialRole ? 2 : 1);
    setAuthMode('signup');
    setDisplayName(
      nextRole === 'teacher'
        ? classroom.teacherDisplayName || 'Ms. Patel'
        : family.parentName || 'Parent',
    );
    setPassword('');
    setGdprAccepted(true);
    setChildName('');
    setChildAge(6);
    setChildCompanion('athena_owl');
    setChildWearable('laurel_wreath');
    setChildClassCode('');
    setSchoolName(classroom.schoolName || 'Oakwood Primary');
    setClassName(classroom.className || 'Year 2');
    setTeacherName(classroom.teacherDisplayName || 'Ms. Patel');
    setCreatedClassCode(null);
    setCopiedCode(false);
  }, [
    open,
    initialRole,
    family.parentName,
    classroom.schoolName,
    classroom.className,
    classroom.teacherDisplayName,
  ]);

  const handleChooseRole = (selected: 'parent' | 'teacher') => {
    setRole(selected);
    setDisplayName(
      selected === 'teacher'
        ? classroom.teacherDisplayName || 'Ms. Patel'
        : family.parentName || 'Parent',
    );
    setStep(2);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    if (authMode === 'signup' && !gdprAccepted) {
      showToast({
        message: 'GDPR Consent Required',
        subMessage: 'Please accept EU GDPR-K Article 8 consent to create an account.',
        tone: 'danger',
      });
      return;
    }

    setSubmittingAuth(true);
    try {
      if (authMode === 'signin') {
        const res = await signInWithEmail(email, password);
        if (!res.ok) {
          showToast({
            message: 'Sign-in failed',
            subMessage: res.error ?? 'Check your email and password.',
            tone: 'danger',
          });
          return;
        }
        if (res.user) {
          await setAuthSession(res.user);
          playTactileSfx('sparkle');
          showToast({
            message: 'Signed in to EU Cloud (Paris)',
            subMessage: res.user.email,
            tone: 'olive',
          });
          setPassword('');
          setStep(3);
        }
      } else {
        const res = await signUpAdultAccount({
          email,
          password,
          displayName: displayName.trim() || (role === 'teacher' ? 'Teacher' : 'Parent'),
          role,
          gdprConsentAccepted: gdprAccepted,
        });
        if (!res.ok) {
          showToast({
            message: 'Account creation failed',
            subMessage: res.error ?? 'Could not create EU account.',
            tone: 'danger',
          });
          return;
        }
        if (res.needsConfirmation) {
          playTactileSfx('pop');
          showToast({
            message: 'Confirm your email to activate EU Cloud',
            subMessage: 'Verification link sent. You can continue setup now!',
            tone: 'cobalt',
          });
          if (role === 'teacher' && displayName.trim()) {
            setTeacherName(displayName.trim());
          }
          setPassword('');
          setStep(3);
          return;
        }
        if (res.user) {
          await setAuthSession(res.user);
          playTactileSfx('sparkle');
          showToast({
            message: 'EU Account Created & Synced!',
            subMessage: 'GDPR Art. 8 consent logged in Paris (eu-west-3).',
            tone: 'olive',
          });
          if (role === 'teacher' && displayName.trim()) {
            setTeacherName(displayName.trim());
          }
          setPassword('');
          setStep(3);
        }
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleCreateChildSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = addChild({
      displayName: childName,
      age: childAge,
      wearable: childWearable,
      companion: childCompanion,
      classCode: childClassCode,
    });
    if (!res.ok) {
      showToast({
        message: 'Child nickname required',
        subMessage: 'Please enter your child’s first name or nickname.',
        tone: 'danger',
      });
      return;
    }

    const cleanName = childName.trim();
    playTactileSfx('sparkle');
    showToast({
      message: `Καλώς ήρθες, ${cleanName}! • Explorer Ready`,
      subMessage: res.linkedToClass
        ? `Linked to ${classroom.schoolName} (${classroom.className}).`
        : 'Added in Family Self-Paced Mode.',
      tone: 'olive',
    });

    onClose();
    if (location.pathname !== '/parent') {
      navigate('/kid/home');
    }
  };

  const handleCreateClassroomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      setCreatedClassCode(classroom.classCode);
      playTactileSfx('sparkle');
      showToast({
        message: `Demo Classroom Ready • ${classroom.classCode}`,
        subMessage: 'Share this demo code or open the Teacher Portal.',
        tone: 'cobalt',
      });
      return;
    }

    setCreatingClass(true);
    try {
      const res = await createTeacherClassroom({
        schoolName,
        className,
        teacherDisplayName: teacherName || 'Ms. Patel',
      });
      if (res.ok && res.classCode) {
        setCreatedClassCode(res.classCode);
        playTactileSfx('sparkle');
        showToast({
          message: `EU Classroom Created • ${res.classCode}`,
          subMessage: 'Share this live code with parents to sync levels!',
          tone: 'olive',
        });
      } else {
        showToast({
          message: 'Could not create classroom',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
      }
    } finally {
      setCreatingClass(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    playTactileSfx('pop');
    setCopiedCode(true);
    showToast({
      message: `Copied Class Code: ${code}`,
      subMessage: 'Parents can enter this during setup or in Parent Hub → School Sync.',
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleOpenTeacherPortal = () => {
    onClose();
    if (location.pathname !== '/teacher') {
      navigate('/teacher');
    }
  };

  const activeClassCode = createdClassCode ?? (!authUser ? classroom.classCode : null);

  const steps: { num: WizardStep; label: string }[] = [
    { num: 1, label: '1. Role' },
    { num: 2, label: '2. EU Account & GDPR' },
    { num: 3, label: '3. Setup' },
  ];

  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="onboarding-wizard-title"
      maxWidthClass="max-w-xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
            <Compass className="h-5 w-5" strokeWidth={2.6} />
          </span>
          <div>
            <h2 id="onboarding-wizard-title" className="text-xl font-black text-aegean-navy">
              Guided EU Setup Wizard
            </h2>
            <p className="text-xs font-extrabold text-aegean-cobalt">
              Οδηγός Εγγραφής • Parent &amp; Teacher Onboarding
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onClose();
          }}
          aria-label="Close setup wizard"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* 3-Step Progress Indicator */}
      <div
        aria-label="Onboarding progress"
        className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist/70 p-2"
      >
        {steps.map((s) => {
          const isCurrent = step === s.num;
          const isCompleted = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              disabled={s.num > step}
              onClick={() => {
                if (s.num <= step) {
                  playTactileSfx('pop');
                  setStep(s.num);
                }
              }}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-black transition-colors sm:text-[13px] ${
                isCurrent
                  ? 'border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-[0_2px_0_#B45309]'
                  : isCompleted
                    ? 'bg-olive-green text-cycladic-white'
                    : 'text-aegean-navy-muted opacity-75'
              }`}
            >
              {isCompleted ? <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} /> : null}
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* STEP 1: Choose Role */}
      {step === 1 ? (
        <div className="mt-5 space-y-4">
          <div>
            <h3 className="text-lg font-black text-aegean-navy">
              Who is setting up Mythiko Chorio today?
            </h3>
            <p className="text-sm font-bold text-aegean-navy-muted">
              Επιλέξτε ρόλο • Choose your adult role to personalize your setup.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <MythCard
              interactive
              onClick={() => handleChooseRole('parent')}
              ariaLabel="Parent / Family setup"
              className={`flex flex-col items-start gap-3 p-5 ${
                role === 'parent'
                  ? 'border-aegean-cobalt bg-[#F3F9FF] ring-2 ring-aegean-cobalt/25'
                  : ''
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aegean-cobalt text-cycladic-white">
                  <Users className="h-6 w-6" />
                </span>
                <MythBadge tone="cobalt">Γονέας • Family</MythBadge>
              </div>
              <div>
                <h4 className="text-[17px] font-black text-aegean-navy">Parent / Family</h4>
                <p className="mt-1 text-xs font-bold leading-relaxed text-aegean-navy-muted">
                  Manage child explorer profiles, bedtime fables, screen limits, and optional
                  school link.
                </p>
              </div>
              <span className="mt-auto inline-flex items-center gap-1 text-xs font-black text-aegean-cobalt">
                Continue as Parent <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </MythCard>

            <MythCard
              interactive
              onClick={() => handleChooseRole('teacher')}
              ariaLabel="Teacher / School setup"
              className={`flex flex-col items-start gap-3 p-5 ${
                role === 'teacher'
                  ? 'border-olympus-gold-border bg-olympus-cream ring-2 ring-olympus-gold/40'
                  : ''
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <MythBadge tone="gold">Δασκάλα • School</MythBadge>
              </div>
              <div>
                <h4 className="text-[17px] font-black text-aegean-navy">Teacher / School</h4>
                <p className="mt-1 text-xs font-bold leading-relaxed text-aegean-navy-muted">
                  Create a classroom, control term level releases, share class codes, and view
                  student progress.
                </p>
              </div>
              <span className="mt-auto inline-flex items-center gap-1 text-xs font-black text-aegean-cobalt">
                Continue as Teacher <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </MythCard>
          </div>
        </div>
      ) : null}

      {/* STEP 2: EU Account & GDPR-K */}
      {step === 2 ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-black text-aegean-navy">
                {role === 'teacher'
                  ? 'Δασκάλα • EU Teacher Account'
                  : 'Γονέας • EU Family Account'}
              </h3>
              <p className="text-xs font-bold text-aegean-navy-muted">
                Paris EU Cloud (eu-west-3) • Pseudonymous child profiles, zero child ads or tracking.
              </p>
            </div>
            <MythBadge tone={role === 'teacher' ? 'gold' : 'cobalt'}>
              {role === 'teacher' ? 'Δασκάλα • Teacher' : 'Γονέας • Parent'}
            </MythBadge>
          </div>

          {authUser ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-olive-green/35 bg-olive-tint p-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 shrink-0 text-olive-green" />
                  <div>
                    <div className="text-[15px] font-black text-aegean-navy">
                      Signed in as {authUser.email} (EU Paris eu-west-3)
                    </div>
                    <div className="text-xs font-bold text-olive-green">
                      GDPR-K cloud sync is active and ready.
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <MythButton
                  variant="white"
                  size="portal"
                  icon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setStep(1)}
                >
                  Back
                </MythButton>
                <MythButton
                  variant="olive"
                  size="portal"
                  icon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => setStep(3)}
                >
                  Continue to Step 3 →
                </MythButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {/* Toggle Create EU Account vs Sign In */}
              <div className="grid grid-cols-2 gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setAuthMode('signup');
                  }}
                  className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black sm:text-sm ${
                    authMode === 'signup'
                      ? 'bg-aegean-cobalt text-cycladic-white shadow-sm'
                      : 'text-aegean-navy-muted hover:text-aegean-navy'
                  }`}
                >
                  Create EU Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setAuthMode('signin');
                  }}
                  className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black sm:text-sm ${
                    authMode === 'signin'
                      ? 'bg-aegean-cobalt text-cycladic-white shadow-sm'
                      : 'text-aegean-navy-muted hover:text-aegean-navy'
                  }`}
                >
                  Sign In
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {authMode === 'signup' ? (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="wizard-display-name"
                      className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      {role === 'teacher' ? 'Teacher Display Name' : 'Parent Display Name'}
                    </label>
                    <input
                      id="wizard-display-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={role === 'teacher' ? 'e.g. Ms. Patel' : 'e.g. Maria'}
                      className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[14.5px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="wizard-email"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                  >
                    Email Address
                  </label>
                  <input
                    id="wizard-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="adult@example.com"
                    className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[14.5px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wizard-password"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                  >
                    Password (min 6 chars)
                  </label>
                  <input
                    id="wizard-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[14.5px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                  />
                </div>
              </div>

              {authMode === 'signup' ? (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3 text-xs font-bold leading-relaxed text-aegean-navy">
                  <input
                    type="checkbox"
                    checked={gdprAccepted}
                    onChange={(e) => setGdprAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-aegean-cobalt"
                  />
                  <span>
                    <strong className="font-black">EU GDPR-K Article 8 Consent:</strong> I confirm I
                    am a parent/guardian or educator consenting to EU Paris (
                    <code>eu-west-3</code>) data residency. Child profiles are pseudonymous (no
                    child email or login), and I can export or delete all data anytime.
                  </span>
                </label>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <MythButton
                  variant="white"
                  size="portal"
                  icon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setStep(1)}
                >
                  Back
                </MythButton>
                <MythButton
                  type="submit"
                  variant="cobalt"
                  size="portal"
                  disabled={submittingAuth}
                >
                  {submittingAuth
                    ? 'Connecting...'
                    : authMode === 'signin'
                      ? 'Sign In & Continue'
                      : 'Create EU Account & Continue'}
                </MythButton>
              </div>

              <div className="border-t-2 border-aegean-mist pt-2.5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setStep(3);
                  }}
                  className="text-xs font-extrabold text-aegean-cobalt underline hover:text-aegean-navy"
                >
                  Continue in Local Demo Mode →
                </button>
              </div>
            </form>
          )}
        </div>
      ) : null}

      {/* STEP 3A: Parent — Create First Child Profile & Optional Class Code */}
      {step === 3 && role === 'parent' ? (
        <form onSubmit={handleCreateChildSubmit} className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-black text-aegean-navy">
                Create Child Explorer Profile
              </h3>
              <p className="text-xs font-bold text-aegean-navy-muted">
                Δημιουργία Παιδιού • Pseudonymous nickname only (no child email required).
              </p>
            </div>
            <MythBadge tone="olive">Γονέας • Parent</MythBadge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="wizard-child-name"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Child Nickname
              </label>
              <input
                id="wizard-child-name"
                type="text"
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="e.g. Sophia"
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="wizard-child-age"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Age (4–12)
              </label>
              <select
                id="wizard-child-age"
                value={childAge}
                onChange={(e) => setChildAge(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[15px] font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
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
              Mythic Companion • Μυθικός Φίλος
            </span>
            <div className="grid grid-cols-2 gap-2">
              {COMPANION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setChildCompanion(opt.id);
                  }}
                  className={`myth-tactile flex min-h-[44px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs font-extrabold sm:text-sm ${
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
              Greek Wearable • Ελληνικό Αξεσουάρ
            </span>
            <div className="grid grid-cols-2 gap-2">
              {WEARABLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    setChildWearable(opt.id);
                  }}
                  className={`myth-tactile flex min-h-[44px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs font-extrabold sm:text-sm ${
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
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="wizard-class-code"
                className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Teacher Class Code (Optional)
              </label>
              <button
                type="button"
                onClick={() => setChildClassCode(classroom.classCode)}
                className="text-xs font-black text-aegean-cobalt underline"
              >
                Use {classroom.classCode}
              </button>
            </div>
            <input
              id="wizard-class-code"
              type="text"
              value={childClassCode}
              onChange={(e) => setChildClassCode(e.target.value.toUpperCase())}
              placeholder="e.g. OAK-204"
              className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <MythButton
              variant="white"
              size="portal"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => setStep(2)}
            >
              Back
            </MythButton>
            <MythButton
              type="submit"
              variant="olive"
              size="portal"
              icon={<Plus className="h-4 w-4" />}
            >
              {location.pathname === '/parent'
                ? 'Create Profile'
                : 'Create & Start Exploring →'}
            </MythButton>
          </div>
        </form>
      ) : null}

      {/* STEP 3B: Teacher — Create Classroom & Share Code */}
      {step === 3 && role === 'teacher' ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-black text-aegean-navy">
                Create Classroom &amp; Share Class Code
              </h3>
              <p className="text-xs font-bold text-aegean-navy-muted">
                Δημιουργία Τάξης • Seeds Term 1–3 Odyssey islands and parent join code.
              </p>
            </div>
            <MythBadge tone="gold">Δασκάλα • Teacher</MythBadge>
          </div>

          <form onSubmit={handleCreateClassroomSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="wizard-school-name"
                  className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                >
                  School Name
                </label>
                <input
                  id="wizard-school-name"
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Oakwood Primary"
                  className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="wizard-class-name"
                  className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                >
                  Class Name
                </label>
                <input
                  id="wizard-class-name"
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Year 2"
                  className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="wizard-teacher-name"
                  className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                >
                  Teacher Name
                </label>
                <input
                  id="wizard-teacher-name"
                  type="text"
                  required
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder="Ms. Patel"
                  className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                />
              </div>
            </div>

            {authUser && !createdClassCode ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <MythButton
                  variant="white"
                  size="portal"
                  icon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setStep(2)}
                >
                  Back
                </MythButton>
                <MythButton
                  type="submit"
                  variant="olive"
                  size="portal"
                  disabled={creatingClass}
                  icon={<Sparkles className="h-4 w-4" />}
                >
                  {creatingClass ? 'Creating EU Classroom...' : 'Create Live EU Classroom'}
                </MythButton>
              </div>
            ) : null}
          </form>

          {activeClassCode ? (
            <div className="space-y-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-5 text-center">
              <div className="flex items-center justify-center gap-2">
                <MythBadge tone={authUser ? 'olive' : 'cobalt'}>
                  {authUser ? 'EU Cloud Live Class Code' : 'Local Demo Class Code'}
                </MythBadge>
              </div>
              <div className="text-3xl font-black tracking-[0.14em] text-aegean-navy tabular-nums">
                {activeClassCode}
              </div>
              <p className="text-xs font-bold text-aegean-navy-muted">
                {schoolName} • {className} • {teacherName}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <MythButton
                  variant="gold"
                  size="portal"
                  icon={copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  onClick={() => void handleCopyCode(activeClassCode)}
                >
                  {copiedCode ? `Copied ${activeClassCode}!` : `Copy ${activeClassCode}`}
                </MythButton>
                <MythButton
                  variant="cobalt"
                  size="portal"
                  icon={<ArrowRight className="h-4 w-4" />}
                  onClick={handleOpenTeacherPortal}
                >
                  Open Teacher Portal →
                </MythButton>
              </div>

              {!authUser ? (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-extrabold text-aegean-cobalt underline"
                  >
                    ← Back to create a real EU Cloud account
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </MythModal>
  );
}
