import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythCrest } from '../../components/ui/MythPrimitives';
import type { AccountRole, InvitePreview } from '../../core/types';
import { previewCloudClassInvite } from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import type { AuthMode } from './adultGateQuestions';
import { AuthCard } from './AuthCard';
import { InviteLookupSection, InvitePreviewBanner } from './InvitePreviewBanner';
import { WelcomeHeroColumn } from './WelcomeHeroColumn';

export function WelcomeAuthScreen() {
  const navigate = useNavigate();
  const { code: routeInviteCode } = useParams<{ code?: string }>();
  const trimmedRouteInvite = routeInviteCode?.trim() ?? '';

  const storedPendingInvite = usePlatformStore((s) => s.pendingInviteCode);

  const [role, setRole] = useState<AccountRole>('parent');
  const [mode, setMode] = useState<AuthMode>('signup');
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);

  const [inviteBarOverride, setInviteBarOverride] = useState<{
    routeCode: string;
    open: boolean;
  } | null>(null);
  const inviteBarOpen =
    inviteBarOverride && inviteBarOverride.routeCode === trimmedRouteInvite
      ? inviteBarOverride.open
      : Boolean(trimmedRouteInvite);

  const [inviteLookupInput, setInviteLookupInput] = useState<string>(
    (routeInviteCode ?? storedPendingInvite ?? '').toUpperCase(),
  );
  const [inviteCodeField, setInviteCodeField] = useState<string>(
    (routeInviteCode ?? storedPendingInvite ?? '').toUpperCase(),
  );
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);
  const [manualInviteLoading, setManualInviteLoading] = useState<boolean>(false);
  const [settledRouteCode, setSettledRouteCode] = useState<string>('');
  const [inviteError, setInviteError] = useState<string | null>(null);

  const isInviteLoading =
    manualInviteLoading ||
    (Boolean(trimmedRouteInvite) && settledRouteCode !== trimmedRouteInvite);

  const applyInvitePreviewResult = useCallback(
    (cleaned: string, res: InvitePreview, autoSwitchRole: boolean) => {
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
    },
    [],
  );

  const runInvitePreview = useCallback(
    async (rawCode: string, autoSwitchRole = true) => {
      const cleaned = rawCode.trim().toUpperCase();
      if (!cleaned) {
        setInvitePreview(null);
        setInviteError('Please enter a class or invite code.');
        return;
      }

      setManualInviteLoading(true);
      setInviteError(null);
      try {
        const res = await previewCloudClassInvite(cleaned);
        applyInvitePreviewResult(cleaned, res, autoSwitchRole);
      } catch {
        setInvitePreview(null);
        setInviteError('Could not check invite code. Please check your connection and try again.');
      } finally {
        setManualInviteLoading(false);
      }
    },
    [applyInvitePreviewResult],
  );

  useEffect(() => {
    if (!trimmedRouteInvite) return undefined;
    let cancelled = false;
    const cleaned = trimmedRouteInvite.toUpperCase();

    void (async () => {
      try {
        const res = await previewCloudClassInvite(cleaned);
        if (cancelled) return;
        applyInvitePreviewResult(cleaned, res, true);
      } catch {
        if (cancelled) return;
        setInvitePreview(null);
        setInviteError('Could not check invite code. Please check your connection and try again.');
      } finally {
        if (!cancelled) {
          setSettledRouteCode(trimmedRouteInvite);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [trimmedRouteInvite, applyInvitePreviewResult]);

  const handleCheckInviteSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runInvitePreview(inviteLookupInput, true);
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
              onClick={() =>
                setInviteBarOverride({
                  routeCode: trimmedRouteInvite,
                  open: !inviteBarOpen,
                })
              }
              className="myth-tactile myth-btn-white inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-extrabold"
            >
              <KeyRound className="h-3.5 w-3.5 text-aegean-cobalt" />
              <span>Have a School Invite Code?</span>
            </button>
          </div>
        </header>

        {/* Optional School Invite Code Bar */}
        {inviteBarOpen ? (
          <InviteLookupSection
            inviteLookupInput={inviteLookupInput}
            onInviteLookupInputChange={setInviteLookupInput}
            inviteLoading={isInviteLoading}
            inviteError={inviteError}
            onSubmit={handleCheckInviteSubmit}
          />
        ) : null}

        {/* Warm Golden Cycladic Invite Banner when invite code is valid */}
        {invitePreview?.ok ? (
          <InvitePreviewBanner invitePreview={invitePreview} fallbackCode={inviteCodeField} />
        ) : null}

        {/* Main Two-Column Responsive Layout */}
        <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <WelcomeHeroColumn onPreviewStory={() => navigate('/preview/story')} />

          <AuthCard
            role={role}
            onRoleChange={setRole}
            mode={mode}
            onModeChange={setMode}
            inviteCodeField={inviteCodeField}
            onInviteCodeFieldChange={setInviteCodeField}
            verificationEmail={verificationEmail}
            onVerificationEmailChange={setVerificationEmail}
            resetSentEmail={resetSentEmail}
            onResetSentEmailChange={setResetSentEmail}
            onAuthSuccess={(actualRole) =>
              navigate(actualRole === 'teacher' ? '/teacher' : '/profiles', { replace: true })
            }
          />
        </main>

        <LegalFooter />
      </div>
    </div>
  );
}
