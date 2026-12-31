import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import { supabase } from '../../lib/supabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

function safeDecodeErrorMessage(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function AuthCallbackScreen() {
  const navigate = useNavigate();
  const setAuthSession = usePlatformStore((s) => s.setAuthSession);

  const [status, setStatus] = useState<'verifying' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const handledRef = useRef<boolean>(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    let unmounted = false;
    let timeoutId: number | null = null;
    let unsubscribeAuth: (() => void) | null = null;

    const finalizeUser = async (userId: string, email: string) => {
      await setAuthSession({ userId, email });
      if (unmounted) return;

      const role = usePlatformStore.getState().accountRole;
      if (role === 'teacher') {
        showToast({
          message: 'Email verified! Welcome to Teacher Portal',
          tone: 'olive',
        });
        navigate('/teacher', { replace: true });
      } else {
        showToast({
          message: 'Email verified! Welcome to Mythiko Chorio',
          tone: 'olive',
        });
        navigate('/profiles', { replace: true });
      }
    };

    const failWithError = (msg: string) => {
      if (unmounted) return;
      setStatus('error');
      setErrorMessage(msg);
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
            searchError || hashError || 'Verification link is invalid or has expired.',
          ),
        );
        return;
      }

      // 1. Check if Supabase client already detected/established the session from URL
      const { data: existingData } = await client.auth.getSession();
      if (existingData.session?.user) {
        await finalizeUser(
          existingData.session.user.id,
          existingData.session.user.email ?? '',
        );
        return;
      }

      // 2. PKCE ?code=... exchange
      const code = url.searchParams.get('code');
      if (code) {
        const { data: exchangeData, error: exchangeError } =
          await client.auth.exchangeCodeForSession(code);
        if (exchangeData.session?.user) {
          await finalizeUser(
            exchangeData.session.user.id,
            exchangeData.session.user.email ?? '',
          );
          return;
        }
        // Re-check getSession in case detectSessionInUrl exchanged the code concurrently
        const { data: retryData } = await client.auth.getSession();
        if (retryData.session?.user) {
          await finalizeUser(retryData.session.user.id, retryData.session.user.email ?? '');
          return;
        }
        failWithError(
          exchangeError?.message ||
            'Your verification link has expired or was already used. Please sign in or request a new link.',
        );
        return;
      }

      // 3. Implicit/hash session detection via onAuthStateChange
      let resolved = false;
      const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
        if (resolved || !session?.user) return;
        resolved = true;
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        void finalizeUser(session.user.id, session.user.email ?? '').catch(() => {
          failWithError('We could not complete your sign-in. Please try signing in again.');
        });
      });
      unsubscribeAuth = () => listener.subscription.unsubscribe();

      timeoutId = window.setTimeout(() => {
        if (resolved || unmounted) return;
        void (async () => {
          try {
            const { data: lateCheck } = await client.auth.getSession();
            if (lateCheck.session?.user) {
              resolved = true;
              await finalizeUser(lateCheck.session.user.id, lateCheck.session.user.email ?? '');
              return;
            }
            failWithError(
              'We could not verify this link. It may have expired or already been used.',
            );
          } catch {
            failWithError(
              'We could not verify this link. Please check your connection and try again.',
            );
          }
        })();
      }, 4500);
    };

    void run().catch(() => {
      failWithError(
        'We could not verify this link. Please check your connection and try again.',
      );
    });

    return () => {
      unmounted = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      unsubscribeAuth?.();
    };
  }, [navigate, setAuthSession]);

  return (
    <div className="h-full w-full overflow-y-auto bg-gradient-to-b from-aegean-sky-soft to-aegean-mist px-4 py-8">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center gap-6">
        <div className="myth-panel-static w-full rounded-[28px] p-6 text-center sm:p-8">
          <div className="flex justify-center">
            <MythCrest primary="en" />
          </div>

          {status === 'verifying' ? (
            <div className="mt-6 flex flex-col items-center gap-4">
              <div
                className="h-12 w-12 animate-spin rounded-full border-4 border-aegean-border border-t-aegean-cobalt"
                aria-hidden="true"
              />
              <div>
                <h1 className="text-[20px] font-black text-aegean-navy">
                  Verifying your email...
                </h1>
                <p className="mt-1 text-[14px] font-bold text-aegean-navy-muted">
                  Επιβεβαίωση email • Setting up your Mythiko Chorio account
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-olive-tint px-3 py-1 text-[12px] font-extrabold text-olive-green">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Mythiko Chorio • Secure Account</span>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream text-olympus-gold-dark">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-[20px] font-black text-aegean-navy">
                  Verification Link Unavailable
                </h1>
                <p className="mt-2 rounded-xl border border-aegean-border bg-aegean-mist p-3 text-[13.5px] font-bold text-aegean-navy-muted">
                  {errorMessage}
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
