import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  MailCheck,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythBadge, MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import type { AccountRole, InvitePreview } from '../../core/types';
import { requestPasswordReset } from '../../services/accountServices';
import {
  previewCloudClassInvite,
  resendVerificationEmail,
  signInWithEmail,
  signUpAdultAccount,
} from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type AuthMode = 'signup' | 'signin' | 'forgot';

const RESEND_COOLDOWN_SECS = 45;

const ADULT_CHECK_QUESTIONS = [
  { a: 6, b: 7 },
  { a: 7, b: 8 },
  { a: 9, b: 6 },
  { a: 8, b: 6 },
  { a: 7, b: 9 },
  { a: 8, b: 8 },
] as const;

function pickAdultQuestionIndex(excludeIndex?: number): number {
  if (ADULT_CHECK_QUESTIONS.length <= 1) return 0;
  let next = Math.floor(Math.random() * ADULT_CHECK_QUESTIONS.length);
  if (excludeIndex !== undefined && next === excludeIndex) {
    next = (next + 1) % ADULT_CHECK_QUESTIONS.length;
  }
  return next;
}

export function WelcomeAuthScreen() {
  const navigate = useNavigate();
  const { code: routeInviteCode } = useParams<{ code?: string }>();

  const setAuthSession = usePlatformStore((s) => s.setAuthSession);
  const storedPendingInvite = usePlatformStore((s) => s.pendingInviteCode);

  const [role, setRole] = useState<AccountRole>('parent');
  const [mode, setMode] = useState<AuthMode>('signup');

  const [inviteBarOpen, setInviteBarOpen] = useState<boolean>(Boolean(routeInviteCode));
  const [inviteLookupInput, setInviteLookupInput] = useState<string>(
    (routeInviteCode ?? storedPendingInvite ?? '').toUpperCase(),
  );
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);
  const [inviteLoading, setInviteLoading] = useState<boolean>(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [inviteCodeField, setInviteCodeField] = useState<string>(
    (routeInviteCode ?? storedPendingInvite ?? '').toUpperCase(),
  );
  const [birthYearInput, setBirthYearInput] = useState<string>('');
  const [adultQuestionIdx, setAdultQuestionIdx] = useState<number>(() => pickAdultQuestionIndex());
  const [adultAnswerInput, setAdultAnswerInput] = useState<string>('');
  const [gdprAccepted, setGdprAccepted] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [resending, setResending] = useState<boolean>(false);

  const runInvitePreview = useCallback(
    async (rawCode: string, autoSwitchRole = true) => {
      const cleaned = rawCode.trim().toUpperCase();
      if (!cleaned) {
        setInvitePreview(null);
        setInviteError('Please enter a class or invite code.');
        return;
      }

      setInviteLoading(true);
      setInviteError(null);
      try {
        const res = await previewCloudClassInvite(cleaned);
        if (res.ok) {
          const resolvedCode = (res.code ?? cleaned).toUpperCase();
          usePlatformStore.getState().setPendingInviteCode(resolvedCode);
          setInvitePreview(res);
          setInviteLookupInput(resolvedCode);
          setInviteCodeField(resolvedCode);
          setInviteError(null);
          if (autoSwitchRole) {
            setRole('parent');
            setMode('signup');
            setVerificationEmail(null);
            setResetSentEmail(null);
          }
        } else {
          setInvitePreview(null);
          setInviteError(res.error ?? 'Invite or class code not found.');
        }
      } finally {
        setInviteLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (routeInviteCode && routeInviteCode.trim()) {
      setInviteBarOpen(true);
      void runInvitePreview(routeInviteCode, true);
    }
  }, [routeInviteCode, runInvitePreview]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  const handleRefreshAdultQuestion = () => {
    setAdultQuestionIdx((prev) => pickAdultQuestionIndex(prev));
    setAdultAnswerInput('');
  };

  const handleRoleChange = (nextRole: AccountRole) => {
    setRole(nextRole);
    setFormError(null);
  };

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFormError(null);
    setVerificationEmail(null);
    setResetSentEmail(null);
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFormError('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPasswordReset(cleanEmail);
      if (!res.ok) {
        setFormError(res.error ?? 'Could not send reset link. Please try again.');
        return;
      }
      setResetSentEmail(cleanEmail);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckInviteSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runInvitePreview(inviteLookupInput, true);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFormError('Please enter your email address.');
      return;
    }

    if (mode === 'signup') {
      if (!displayName.trim()) {
        setFormError(
          role === 'teacher'
            ? 'Please enter your Teacher display name.'
            : 'Please enter your Parent / Guardian name.',
        );
        return;
      }
      if (password.length < 6) {
        setFormError('Password must be at least 6 characters.');
        return;
      }

      const currentYear = new Date().getFullYear();
      const parsedBirthYear = Number.parseInt(birthYearInput.trim(), 10);
      if (
        birthYearInput.trim().length !== 4 ||
        Number.isNaN(parsedBirthYear) ||
        parsedBirthYear < 1900 ||
        parsedBirthYear > currentYear ||
        currentYear - parsedBirthYear < 18
      ) {
        setFormError(
          'Only adults (18+) can create a Mythiko Chorio account. Please ask a parent or guardian to sign up.',
        );
        return;
      }

      const activeQuestion = ADULT_CHECK_QUESTIONS[adultQuestionIdx];
      const parsedAnswer = Number.parseInt(adultAnswerInput.trim(), 10);
      if (
        !adultAnswerInput.trim() ||
        Number.isNaN(parsedAnswer) ||
        parsedAnswer !== activeQuestion.a * activeQuestion.b
      ) {
        setFormError('Please check the quick adult maths question and try again.');
        return;
      }

      if (!gdprAccepted) {
        setFormError('Please confirm the adult & privacy consent checkbox to create your account.');
        return;
      }

      const cleanInvite =
        role === 'parent'
          ? inviteCodeField.trim().toUpperCase() ||
            usePlatformStore.getState().pendingInviteCode ||
            null
          : null;

      if (role === 'parent' && cleanInvite) {
        usePlatformStore.getState().setPendingInviteCode(cleanInvite);
      }

      setSubmitting(true);
      try {
        const res = await signUpAdultAccount({
          email: cleanEmail,
          password,
          displayName: displayName.trim(),
          role,
          gdprConsentAccepted: gdprAccepted,
          pendingInviteCode: cleanInvite,
        });

        if (!res.ok) {
          setFormError(res.error ?? 'Could not create account. Please try again.');
          return;
        }

        if (res.needsConfirmation) {
          setVerificationEmail(cleanEmail);
          setResendCooldown(RESEND_COOLDOWN_SECS);
          return;
        }

        if (res.user) {
          await setAuthSession(res.user);
          const actualRole = usePlatformStore.getState().accountRole ?? role;
          navigate(actualRole === 'teacher' ? '/teacher' : '/profiles', { replace: true });
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Sign In mode
    if (!password) {
      setFormError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signInWithEmail(cleanEmail, password);
      if (!res.ok || !res.user) {
        setFormError(res.error ?? 'Sign-in failed. Check your email and password.');
        return;
      }

      await setAuthSession(res.user);
      const actualRole = usePlatformStore.getState().accountRole;

      if (actualRole && actualRole !== role) {
        showToast({
          message:
            actualRole === 'teacher'
              ? 'Signed in to your Teacher account'
              : 'Signed in to your Parent account',
          subMessage: 'Redirected to your account portal.',
          tone: 'cobalt',
        });
      }

      navigate(actualRole === 'teacher' ? '/teacher' : '/profiles', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendEmail = async () => {
    if (!verificationEmail || resendCooldown > 0 || resending) return;
    setResending(true);
    try {
      const res = await resendVerificationEmail(verificationEmail);
      if (res.ok) {
        setResendCooldown(RESEND_COOLDOWN_SECS);
        showToast({
          message: 'Verification email resent!',
          subMessage: `Check ${verificationEmail} (and spam folder).`,
          tone: 'olive',
        });
      } else {
        showToast({
          message: 'Could not resend email',
          subMessage: res.error ?? 'Please wait a moment and try again.',
          tone: 'danger',
        });
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-gradient-to-b from-aegean-sky-soft via-aegean-mist to-cycladic-white">
      {/* Decorative sunlit Aegean horizon header strip */}
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-5 px-4 pb-10 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <MythCrest primary="en" clickable />
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/privacy"
              className="inline-flex items-center gap-1.5 rounded-full border border-olive-green/25 bg-olive-tint px-3.5 py-1.5 text-[13px] font-extrabold text-olive-green transition-colors hover:bg-olive-green hover:text-cycladic-white focus-visible:outline-2 focus-visible:outline-olympus-gold"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Children&apos;s Privacy First</span>
            </Link>
            <button
              type="button"
              onClick={() => setInviteBarOpen((prev) => !prev)}
              className="myth-tactile myth-btn-white inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-extrabold"
            >
              <KeyRound className="h-3.5 w-3.5 text-aegean-cobalt" />
              <span>Have a School Invite Code?</span>
            </button>
          </div>
        </header>

        {/* Optional School Invite Code Bar */}
        {inviteBarOpen ? (
          <section
            aria-label="School Invite Code Lookup"
            className="myth-panel-static rounded-[22px] bg-cycladic-white p-4"
          >
            <form
              onSubmit={handleCheckInviteSubmit}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="flex-1">
                <label
                  htmlFor="school-invite-lookup"
                  className="block text-[13px] font-extrabold text-aegean-navy"
                >
                  Enter your teacher&apos;s Class Code or Invite Code (e.g. MYT-4821 or INV-7XK29)
                </label>
                <input
                  id="school-invite-lookup"
                  type="text"
                  value={inviteLookupInput}
                  onChange={(e) => setInviteLookupInput(e.target.value.toUpperCase())}
                  placeholder="MYT-XXXX or INV-XXXXX"
                  className="mt-1.5 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-extrabold uppercase tracking-wider text-aegean-navy placeholder:font-bold placeholder:normal-case placeholder:tracking-normal placeholder:text-aegean-navy-muted/65 focus:border-aegean-cobalt focus:outline-none"
                />
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:pt-5">
                <MythButton
                  type="submit"
                  variant="gold"
                  size="portal"
                  disabled={inviteLoading}
                >
                  {inviteLoading ? 'Checking...' : 'Preview Invite'}
                </MythButton>
              </div>
            </form>

            {inviteError ? (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-xl border-2 border-olympus-gold-border bg-olympus-cream px-3.5 py-2.5 text-[13.5px] font-bold text-aegean-navy"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-olympus-gold-dark" />
                <span>{inviteError}</span>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Warm Golden Cycladic Invite Banner when invite code is valid */}
        {invitePreview?.ok ? (
          <section
            aria-label="Class Invitation"
            className="rounded-[22px] border-2 border-olympus-gold-border bg-olympus-cream p-4 text-aegean-navy"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                {invitePreview.schoolName ? (
                  <SchoolLogoAvatar
                    schoolName={invitePreview.schoolName}
                    logoUrl={invitePreview.schoolLogoUrl}
                    size="lg"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                    <Sparkles className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <p className="text-[16px] font-black text-aegean-navy sm:text-[17px]">
                    {invitePreview.schoolName
                      ? `Welcome to ${invitePreview.schoolName} on Mythiko Chorio!`
                      : `You're invited to join ${invitePreview.className}`}
                  </p>
                  <p className="mt-0.5 text-[13.5px] font-bold text-aegean-navy-muted">
                    {invitePreview.schoolName && invitePreview.className ? (
                      <>
                        Class: <span className="text-aegean-navy">{invitePreview.className}</span> •{' '}
                      </>
                    ) : null}
                    Teacher: <span className="text-aegean-navy">{invitePreview.teacherDisplayName}</span>
                    {invitePreview.childHintName ? (
                      <>
                        {' '}
                        • For explorer:{' '}
                        <span className="text-aegean-navy">{invitePreview.childHintName}</span>
                      </>
                    ) : null}
                  </p>
                </div>
              </div>
              <MythBadge tone="gold">Code: {invitePreview.code ?? inviteCodeField}</MythBadge>
            </div>
          </section>
        ) : null}

        {/* Main Two-Column Responsive Layout */}
        <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Sunlit Hero + Prominent Guest Story Teaser CTA */}
          <div className="flex flex-col gap-5 lg:col-span-6">
            <section className="myth-panel-static rounded-[28px] p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <MythBadge tone="cobalt">Ages 4–7 • Greek &amp; English</MythBadge>
                <MythBadge tone="gold">Μυθικό Χωριό</MythBadge>
              </div>

              <h1 className="mt-3 text-[26px] font-black leading-tight tracking-tight text-aegean-navy sm:text-[34px]">
                Greek Adventures &amp; Bedtime Aesop&apos;s Fables
              </h1>
              <p className="mt-2.5 text-[15px] font-bold leading-relaxed text-aegean-navy-muted sm:text-[16px]">
                Interactive spoken Greek stories, playful Aegean islands, and school-connected
                classrooms — built for families and teachers with children&apos;s privacy at heart.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-aegean-border bg-aegean-mist p-3">
                  <div className="text-[13.5px] font-black text-aegean-navy">
                    4 Bedtime Fables
                  </div>
                  <div className="mt-0.5 text-[12px] font-bold text-aegean-navy-muted">
                    Word-by-word Greek audio &amp; hotspots
                  </div>
                </div>
                <div className="rounded-2xl border border-aegean-border bg-aegean-mist p-3">
                  <div className="text-[13.5px] font-black text-aegean-navy">
                    Odyssey &amp; 3D Village
                  </div>
                  <div className="mt-0.5 text-[12px] font-bold text-aegean-navy-muted">
                    8 islands, mini-games &amp; trophies
                  </div>
                </div>
                <div className="rounded-2xl border border-aegean-border bg-aegean-mist p-3">
                  <div className="text-[13.5px] font-black text-aegean-navy">
                    School-to-Home
                  </div>
                  <div className="mt-0.5 text-[12px] font-bold text-aegean-navy-muted">
                    Term unlocks &amp; Laurel Points
                  </div>
                </div>
              </div>
            </section>

            {/* Prominent Guest Story Teaser Card (No Account Needed) */}
            <section
              aria-label="Free Bedtime Fable Preview"
              className="myth-panel-static overflow-hidden rounded-[28px] border-olympus-gold-border bg-olympus-cream"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="relative h-48 sm:col-span-5 sm:h-auto">
                  <img
                    src="/images/mythiko/fable_tortoise_hare.webp"
                    alt="The Tortoise and the Hare illustration"
                    decoding="async"
                    {...({ fetchpriority: 'high' } as Record<string, string>)}
                    width={1280}
                    height={720}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                  <div className="absolute left-3 top-3">
                    <MythBadge tone="gold">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Free Preview</span>
                    </MythBadge>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 p-5 sm:col-span-7">
                  <div>
                    <p className="text-[12px] font-black uppercase tracking-wider text-olympus-gold-dark">
                      No Account Needed • Χωρίς Εγγραφή
                    </p>
                    <h2 className="mt-1 text-[18px] font-black leading-snug text-aegean-navy sm:text-[20px]">
                      Δοκίμασε έναν Δωρεάν Μύθο • Preview 1 Free Bedtime Fable
                    </h2>
                    <p className="mt-1.5 text-[13.5px] font-bold leading-relaxed text-aegean-navy-muted">
                      Listen to{' '}
                      <span className="text-aegean-navy">
                        The Tortoise &amp; the Hare (Η Χελώνα και ο Λαγός)
                      </span>{' '}
                      in Greek with interactive word hotspots — no account required.
                    </p>
                  </div>

                  <div>
                    <MythButton
                      variant="gold"
                      size="portal"
                      icon={<Play className="h-4 w-4 fill-current" />}
                      onClick={() => navigate('/preview/story')}
                      className="w-full sm:w-auto"
                    >
                      Listen Free Now • Άκουσε Δωρεάν
                    </MythButton>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Role-Separated Adult Auth Card */}
          <section
            aria-label="Sign Up or Sign In"
            className="myth-panel-static rounded-[28px] p-5 sm:p-7 lg:col-span-6"
          >
            {/* Mutually Exclusive Role Tabs */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="tablist" aria-label="Account Role">
              <button
                type="button"
                role="tab"
                aria-selected={role === 'parent'}
                onClick={() => handleRoleChange('parent')}
                className={`myth-tactile flex flex-col items-start rounded-2xl border-2 p-3.5 text-left ${
                  role === 'parent'
                    ? 'border-aegean-cobalt bg-aegean-sky-soft text-aegean-navy shadow-[0_4px_0_#072F63]'
                    : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_4px_0_#9BC1EE] hover:border-aegean-cobalt/60'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[14.5px] font-black text-aegean-navy">
                    <Users className="h-4 w-4 text-aegean-cobalt" />
                    <span>Parent / Family</span>
                  </span>
                  {role === 'parent' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-aegean-cobalt" />
                  ) : null}
                </div>
                <span className="mt-0.5 text-[11.5px] font-extrabold text-aegean-cobalt">
                  Personal Email
                </span>
                <span className="mt-1 text-[12px] font-bold leading-snug text-aegean-navy-muted">
                  Create child explorer profiles, enjoy bedtime Aesop&apos;s Fables, and link to a
                  school class.
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={role === 'teacher'}
                onClick={() => handleRoleChange('teacher')}
                className={`myth-tactile flex flex-col items-start rounded-2xl border-2 p-3.5 text-left ${
                  role === 'teacher'
                    ? 'border-aegean-cobalt bg-aegean-sky-soft text-aegean-navy shadow-[0_4px_0_#072F63]'
                    : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_4px_0_#9BC1EE] hover:border-aegean-cobalt/60'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[14.5px] font-black text-aegean-navy">
                    <GraduationCap className="h-4 w-4 text-aegean-cobalt" />
                    <span>School / Teacher</span>
                  </span>
                  {role === 'teacher' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-aegean-cobalt" />
                  ) : null}
                </div>
                <span className="mt-0.5 text-[11.5px] font-extrabold text-aegean-cobalt">
                  School Email
                </span>
                <span className="mt-1 text-[12px] font-bold leading-snug text-aegean-navy-muted">
                  Register your school, manage multiple classes, schedule Term level releases, and
                  invite parents.
                </span>
              </button>
            </div>

            {/* Separate-Account Privacy Callout */}
            <p className="mt-3 rounded-xl border border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[12px] font-bold leading-relaxed text-aegean-navy-muted">
              <span className="font-black text-aegean-navy">
                Are you both a teacher and a parent?
              </span>{' '}
              Please use your school email for your Teacher account and your personal email for your
              Parent account to keep school and family records safely separated.
            </p>

            {/* Email Verification Pending State */}
            {verificationEmail ? (
              <div className="mt-5 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-5 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                  <MailCheck className="h-7 w-7" />
                </div>
                <h2 className="mt-3 text-[20px] font-black text-aegean-navy">
                  Check Your Email to Verify • Έλεγξε το Email σου
                </h2>
                <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                  We sent a verification link to{' '}
                  <span className="font-black text-aegean-navy">{verificationEmail}</span>. Click
                  the link in that email to verify your address and enter your{' '}
                  {role === 'teacher' ? 'Teacher Portal' : 'Family Profiles'}.
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                  <MythButton
                    variant="gold"
                    size="portal"
                    icon={<RefreshCw className="h-4 w-4" />}
                    disabled={resendCooldown > 0 || resending}
                    onClick={handleResendEmail}
                  >
                    {resending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend Email (${resendCooldown}s)`
                        : 'Resend Verification Email'}
                  </MythButton>
                  <MythButton
                    variant="white"
                    size="portal"
                    onClick={() => handleModeChange('signin')}
                  >
                    Back to Sign In
                  </MythButton>
                </div>
              </div>
            ) : mode === 'forgot' ? (
              <div className="mt-5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/50 p-5">
                {resetSentEmail ? (
                  <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-olive-green/30 bg-olive-tint text-olive-green">
                      <MailCheck className="h-6 w-6" />
                    </div>
                    <h2 className="mt-3 text-[19px] font-black text-aegean-navy">
                      Reset Link Sent • Έλεγξε το Email σου
                    </h2>
                    <p className="mt-2 rounded-xl border border-olive-green/25 bg-olive-tint px-3.5 py-3 text-[13.5px] font-bold leading-relaxed text-aegean-navy">
                      Reset link sent! If an account exists for{' '}
                      <span className="font-black">{resetSentEmail}</span>, check your inbox for a
                      password reset link.
                    </p>
                    <div className="mt-4">
                      <MythButton
                        variant="white"
                        size="portal"
                        icon={<ArrowLeft className="h-4 w-4" />}
                        onClick={() => handleModeChange('signin')}
                        className="w-full"
                      >
                        Back to Sign In
                      </MythButton>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} className="flex flex-col gap-3.5" noValidate>
                    <div>
                      <h2 className="text-[18px] font-black text-aegean-navy">
                        Reset Password • Επαναφορά Κωδικού
                      </h2>
                      <p className="mt-1 text-[13px] font-bold text-aegean-navy-muted">
                        Enter your account email and we will send you a password reset link.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-forgot-email"
                        className="block text-[13px] font-extrabold text-aegean-navy"
                      >
                        Email Address
                      </label>
                      <input
                        id="auth-forgot-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          role === 'teacher' ? 'teacher@greekschool.org' : 'parent@example.com'
                        }
                        className="mt-1 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3.5 py-2.5 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>

                    {formError ? (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border-2 border-danger/40 bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-extrabold text-danger"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    ) : null}

                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <MythButton
                        type="submit"
                        variant="cobalt"
                        size="portal"
                        disabled={submitting}
                        icon={<ArrowRight className="h-4 w-4" />}
                        className="flex-1"
                      >
                        {submitting ? 'Sending...' : 'Send Reset Link'}
                      </MythButton>
                      <MythButton
                        type="button"
                        variant="white"
                        size="portal"
                        icon={<ArrowLeft className="h-4 w-4" />}
                        onClick={() => handleModeChange('signin')}
                      >
                        Back to Sign In
                      </MythButton>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <>
                {/* Sign Up / Sign In Mode Toggle */}
                <div className="mt-5 flex rounded-2xl border-2 border-aegean-border bg-aegean-mist p-1">
                  <button
                    type="button"
                    onClick={() => handleModeChange('signup')}
                    className={`myth-tactile flex-1 rounded-xl px-4 py-2 text-[14px] font-black transition-colors ${
                      mode === 'signup'
                        ? 'bg-aegean-cobalt text-cycladic-white shadow-[0_3px_0_#072F63]'
                        : 'bg-transparent text-aegean-navy-muted hover:text-aegean-navy'
                    }`}
                  >
                    Create Account (Sign Up)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange('signin')}
                    className={`myth-tactile flex-1 rounded-xl px-4 py-2 text-[14px] font-black transition-colors ${
                      mode === 'signin'
                        ? 'bg-aegean-cobalt text-cycladic-white shadow-[0_3px_0_#072F63]'
                        : 'bg-transparent text-aegean-navy-muted hover:text-aegean-navy'
                    }`}
                  >
                    Sign In
                  </button>
                </div>

                {/* Auth Form */}
                <form onSubmit={handleAuthSubmit} className="mt-4 flex flex-col gap-3.5" noValidate>
                  {mode === 'signup' ? (
                    <div>
                      <label
                        htmlFor="auth-display-name"
                        className="block text-[13px] font-extrabold text-aegean-navy"
                      >
                        {role === 'teacher' ? 'Teacher Display Name' : 'Parent / Guardian Name'}
                      </label>
                      <input
                        id="auth-display-name"
                        type="text"
                        autoComplete="name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={
                          role === 'teacher' ? 'e.g. Ms. Eleni Papadopoulou' : 'e.g. Maria Nikou'
                        }
                        className="mt-1 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>
                  ) : null}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-[13px] font-extrabold text-aegean-navy"
                    >
                      {role === 'teacher' ? 'School Email' : 'Personal Email'}
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={
                        role === 'teacher' ? 'teacher@greekschool.org' : 'parent@example.com'
                      }
                      className="mt-1 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-[13px] font-extrabold text-aegean-navy"
                    >
                      Password {mode === 'signup' ? '(min. 6 characters)' : ''}
                    </label>
                    <div className="relative mt-1">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border-2 border-aegean-border bg-aegean-mist py-2.5 pl-3.5 pr-11 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-aegean-navy-muted hover:text-aegean-navy"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {mode === 'signin' ? (
                      <div className="mt-1.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleModeChange('forgot')}
                          className="text-[13px] font-extrabold text-aegean-cobalt underline-offset-2 hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-olympus-gold"
                        >
                          Forgot password? • Ξέχασες τον κωδικό;
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {mode === 'signup' && role === 'parent' ? (
                    <div>
                      <label
                        htmlFor="auth-invite-code"
                        className="block text-[13px] font-extrabold text-aegean-navy"
                      >
                        Class or Invite Code{' '}
                        <span className="font-bold text-aegean-navy-muted">(Optional)</span>
                      </label>
                      <input
                        id="auth-invite-code"
                        type="text"
                        value={inviteCodeField}
                        onChange={(e) => setInviteCodeField(e.target.value.toUpperCase())}
                        placeholder="e.g. MYT-4821 or INV-XXXXX"
                        className="mt-1 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-extrabold uppercase tracking-wider text-aegean-navy placeholder:font-bold placeholder:normal-case placeholder:tracking-normal placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>
                  ) : null}

                  {mode === 'signup' ? (
                    <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 shrink-0 text-aegean-cobalt" />
                        <span className="text-[13px] font-black text-aegean-navy">
                          Adult Verification (18+)
                        </span>
                      </div>

                      <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                        <div className="flex flex-col">
                          <div className="flex min-h-[28px] items-center">
                            <label
                              htmlFor="auth-birth-year"
                              className="block text-[12.5px] font-extrabold text-aegean-navy"
                            >
                              Year of Birth
                            </label>
                          </div>
                          <input
                            id="auth-birth-year"
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={birthYearInput}
                            onChange={(e) =>
                              setBirthYearInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                            placeholder="e.g. 1988"
                            className="mt-1 h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-[14.5px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-col">
                          <div className="flex min-h-[28px] items-center justify-between gap-2">
                            <label
                              htmlFor="auth-adult-check"
                              className="block text-[12.5px] font-extrabold text-aegean-navy"
                            >
                              Quick Adult Check: {ADULT_CHECK_QUESTIONS[adultQuestionIdx].a} &times;{' '}
                              {ADULT_CHECK_QUESTIONS[adultQuestionIdx].b} = ?
                            </label>
                            <button
                              type="button"
                              onClick={handleRefreshAdultQuestion}
                              aria-label="New adult verification question"
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-aegean-border bg-cycladic-white text-aegean-cobalt hover:border-aegean-cobalt focus-visible:outline-2 focus-visible:outline-olympus-gold"
                            >
                              <RefreshCw className="h-3 w-3" />
                            </button>
                          </div>
                          <input
                            id="auth-adult-check"
                            type="text"
                            inputMode="numeric"
                            maxLength={3}
                            value={adultAnswerInput}
                            onChange={(e) =>
                              setAdultAnswerInput(e.target.value.replace(/\D/g, '').slice(0, 3))
                            }
                            placeholder="Answer"
                            className="mt-1 h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-[14.5px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                          />
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] font-bold leading-snug text-aegean-navy-muted">
                        Checked locally to confirm you are 18+ — never saved.
                      </p>
                    </div>
                  ) : null}

                  {mode === 'signup' ? (
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border-2 border-aegean-border bg-aegean-mist/70 p-3 text-[12.5px] font-bold leading-snug text-aegean-navy">
                      <input
                        type="checkbox"
                        checked={gdprAccepted}
                        onChange={(e) => setGdprAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-aegean-cobalt"
                      />
                      <span>
                        {role === 'teacher'
                          ? 'I confirm I am an adult (18+) and authorised educator, and I agree to the '
                          : 'I confirm I am an adult (18+) parent or legal guardian, and I agree to the '}
                        <Link
                          to="/privacy"
                          className="underline text-aegean-cobalt hover:text-aegean-cobalt-dark"
                        >
                          Privacy &amp; Children&apos;s Data Policy
                        </Link>{' '}
                        and{' '}
                        <Link
                          to="/terms"
                          className="underline text-aegean-cobalt hover:text-aegean-cobalt-dark"
                        >
                          Terms of Use
                        </Link>
                        .
                      </span>
                    </label>
                  ) : null}

                  {formError ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border-2 border-danger/40 bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-extrabold text-danger"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  ) : null}

                  <MythButton
                    type="submit"
                    variant="cobalt"
                    size="portal"
                    disabled={submitting}
                    icon={<ArrowRight className="h-4 w-4" />}
                    className="mt-1 w-full"
                  >
                    {submitting
                      ? mode === 'signup'
                        ? 'Creating Account...'
                        : 'Signing In...'
                      : mode === 'signup'
                        ? role === 'teacher'
                          ? 'Create Teacher Account'
                          : 'Create Parent Account'
                        : 'Sign In'}
                  </MythButton>
                </form>
              </>
            )}
          </section>
        </main>

        <LegalFooter />
      </div>
    </div>
  );
}
