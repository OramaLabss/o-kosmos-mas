import type { FormEvent } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, MailCheck } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { AccountRole } from '../../core/types';

interface ForgotPasswordCardProps {
  role: AccountRole;
  email: string;
  onEmailChange: (value: string) => void;
  resetSentEmail: string | null;
  formError: string | null;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
  onBackToSignIn: () => void;
}

export function ForgotPasswordCard({
  role,
  email,
  onEmailChange,
  resetSentEmail,
  formError,
  submitting,
  onSubmit,
  onBackToSignIn,
}: ForgotPasswordCardProps) {
  return (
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
            <span className="font-black">{resetSentEmail}</span>, check your inbox for a password
            reset link.
          </p>
          <div className="mt-4">
            <MythButton
              variant="white"
              size="portal"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={onBackToSignIn}
              className="w-full"
            >
              Back to Sign In
            </MythButton>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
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
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder={role === 'teacher' ? 'teacher@greekschool.org' : 'parent@example.com'}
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
              onClick={onBackToSignIn}
            >
              Back to Sign In
            </MythButton>
          </div>
        </form>
      )}
    </div>
  );
}
