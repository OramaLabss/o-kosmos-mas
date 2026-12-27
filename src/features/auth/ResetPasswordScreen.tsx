import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import { supabase } from '../../lib/supabase';
import { updateAccountPassword } from '../../services/accountServices';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type RecoveryStatus = 'checking' | 'ready' | 'error';

function safeDecodeErrorMessage(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function ResetPasswordScreen() {
  const navigate = useNavigate();
  const setAuthSession = usePlatformStore((s) => s.setAuthSession);

  const [status, setStatus] = useState<RecoveryStatus>('checking');
  const [recoverySession, setRecoverySession] = useState<Session | null>(null);
  const [linkError, setLinkError] = useState<string>('');

  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handledRef = useRef<boolean>(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    let unmounted = false;
    let timeoutId: number | null = null;
    let unsubscribeAuth: (() => void) | null = null;

    const markReady = (session: Session) => {
      if (unmounted) return;
      setRecoverySession(session);
      setStatus('ready');
    };

    const failWithError = (msg: string) => {
      if (unmounted) return;
      setStatus('error');
      setLinkError(msg);
    };

    const run = async () => {
      if (!supabase) {
        failWithError('Cloud authentication is not configured in this environment.');
        return;
      }
      const client = supabase;

      const url = new URL(window.location.href);
      const searchError =
        url.searchParams.get('error_description') || url.searchParams.get('error');
      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
      const hashError = hashParams.get('error_description') || hashParams.get('error');

      if (searchError || hashError) {
        failWithError(
          safeDecodeErrorMessage(
            searchError || hashError || 'Password reset link is invalid or has expired.',
          ),
        );
        return;
      }

      // 1. Check if Supabase already established the recovery session from URL
      const { data: existingData } = await client.auth.getSession();
      if (existingData.session?.user) {
        markReady(existingData.session);
        return;
      }

      // 2. PKCE ?code=... exchange
      const code = url.searchParams.get('code');
      if (code) {
        const { data: exchangeData, error: exchangeError } =
          await client.auth.exchangeCodeForSession(code);
        if (exchangeData.session?.user) {
          markReady(exchangeData.session);
          return;
        }
        const { data: retryData } = await client.auth.getSession();
        if (retryData.session?.user) {
          markReady(retryData.session);
          return;
        }
        failWithError(
          exchangeError?.message ||
            'Your password reset link has expired or was already used. Please request a new one.',
        );
        return;
      }

      // 3. Implicit/hash recovery detection via onAuthStateChange
      let resolved = false;
      const { data: listener } = client.auth.onAuthStateChange((event, session) => {
        if (
          resolved ||
          !session?.user ||
          (event !== 'PASSWORD_RECOVERY' && event !== 'SIGNED_IN')
        ) {
          return;
        }
        resolved = true;
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        markReady(session);
      });
      unsubscribeAuth = () => listener.subscription.unsubscribe();

      const hasHashToken =
        hashParams.has('access_token') ||
        hashParams.get('type') === 'recovery' ||
        url.hash.includes('access_token');

      timeoutId = window.setTimeout(
        () => {
          if (resolved || unmounted) return;
          void (async () => {
            try {
              const { data: lateCheck } = await client.auth.getSession();
              if (lateCheck.session?.user) {
                resolved = true;
                markReady(lateCheck.session);
                return;
              }
              failWithError(
                'This password reset link is missing, invalid, or has expired. Please request a new link from Sign In.',
              );
            } catch {
              failWithError(
                'We could not verify this reset link. Please check your connection and try again.',
              );
            }
          })();
        },
        hasHashToken ? 4500 : 1200,
      );
    };

    void run().catch(() => {
      failWithError(
        'We could not verify this reset link. Please check your connection and try again.',
      );
    });

    return () => {
      unmounted = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      unsubscribeAuth?.();
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (newPassword.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match. Please enter the same password twice.');
      return;
    }
    if (!recoverySession?.user) {
      setFormError('Your reset session expired. Please request a new reset link.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await updateAccountPassword(newPassword);
      if (!res.ok) {
        setFormError(res.error ?? 'Could not update password. Please try again.');
        return;
      }

      await setAuthSession({
        userId: recoverySession.user.id,
        email: recoverySession.user.email ?? '',
      });

      showToast({
        message: 'Password updated!',
        tone: 'olive',
      });

      const accountRole = usePlatformStore.getState().accountRole;
      if (accountRole === 'teacher') {
        navigate('/teacher', { replace: true });
      } else if (accountRole === 'parent') {
        navigate('/profiles', { replace: true });
      } else {
        navigate('/welcome', { replace: true });
      }
    } catch {
      setFormError('Could not update password. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-gradient-to-b from-aegean-sky-soft via-aegean-mist to-cycladic-white px-4 py-8">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center gap-6">
        <div className="myth-panel-static w-full rounded-[28px] p-6 sm:p-8">
          <div className="flex justify-center">
            <MythCrest primary="en" />
          </div>

          {status === 'checking' ? (
            <div className="mt-6 flex flex-col items-center gap-4 text-center">
              <div
                className="h-12 w-12 animate-spin rounded-full border-4 border-aegean-border border-t-aegean-cobalt"
                aria-hidden="true"
              />
              <div>
                <h1 className="text-[20px] font-black text-aegean-navy">
                  Preparing Password Reset...
                </h1>
                <p className="mt-1 text-[14px] font-bold text-aegean-navy-muted">
                  Επαναφορά Κωδικού • Verifying your secure reset link
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-olive-tint px-3 py-1 text-[12px] font-extrabold text-olive-green">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Mythiko Chorio • Secure Account</span>
              </div>
            </div>
          ) : status === 'ready' ? (
          <div className="mt-6">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-aegean-border bg-aegean-sky-soft text-aegean-cobalt">
                <KeyRound className="h-6 w-6" />
              </div>
              <h1 className="mt-3 text-[22px] font-black text-aegean-navy">
                Επαναφορά Κωδικού • Set New Password
              </h1>
              <p className="mt-1 text-[13.5px] font-bold text-aegean-navy-muted">
                Choose a strong password of at least 8 characters for your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5" noValidate>
              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-[13px] font-extrabold text-aegean-navy"
                >
                  New Password (min. 8 characters)
                </label>
                <div className="relative mt-1">
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border-2 border-aegean-border bg-aegean-mist py-2.5 pl-3.5 pr-11 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-aegean-navy-muted hover:text-aegean-navy"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-[13px] font-extrabold text-aegean-navy"
                >
                  Confirm New Password
                </label>
                <div className="relative mt-1">
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border-2 border-aegean-border bg-aegean-mist py-2.5 pl-3.5 pr-11 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-aegean-navy-muted hover:text-aegean-navy"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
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

              <MythButton
                type="submit"
                variant="cobalt"
                size="portal"
                disabled={submitting}
                icon={<CheckCircle2 className="h-4 w-4" />}
                className="mt-1 w-full"
              >
                {submitting ? 'Updating Password...' : 'Update Password'}
              </MythButton>
            </form>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream text-olympus-gold-dark">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-[20px] font-black text-aegean-navy">
                Reset Link Unavailable
              </h1>
              <p className="mt-2 rounded-xl border border-aegean-border bg-aegean-mist p-3 text-[13.5px] font-bold text-aegean-navy-muted">
                {linkError}
              </p>
            </div>
            <MythButton
              variant="cobalt"
              size="portal"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/welcome', { replace: true })}
              className="w-full"
            >
              Back to Welcome &amp; Sign In
            </MythButton>
          </div>
        )}
        </div>

        <LegalFooter className="w-full" />
      </div>
    </div>
  );
}
