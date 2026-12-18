import { MailCheck, RefreshCw } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { AccountRole } from '../../core/types';

interface VerificationSentCardProps {
  verificationEmail: string;
  role: AccountRole;
  resendCooldown: number;
  resending: boolean;
  onResendEmail: () => void;
  onBackToSignIn: () => void;
}

export function VerificationSentCard({
  verificationEmail,
  role,
  resendCooldown,
  resending,
  onResendEmail,
  onBackToSignIn,
}: VerificationSentCardProps) {
  return (
    <div className="mt-5 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-5 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
        <MailCheck className="h-7 w-7" />
      </div>
      <h2 className="mt-3 text-[20px] font-black text-aegean-navy">
        Check Your Email to Verify • Έλεγξε το Email σου
      </h2>
      <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
        We sent a verification link to{' '}
        <span className="font-black text-aegean-navy">{verificationEmail}</span>. Click the link in
        that email to verify your address and enter your{' '}
        {role === 'teacher' ? 'Teacher Portal' : 'Family Profiles'}.
      </p>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <MythButton
          variant="gold"
          size="portal"
          icon={<RefreshCw className="h-4 w-4" />}
          disabled={resendCooldown > 0 || resending}
          onClick={onResendEmail}
        >
          {resending
            ? 'Sending...'
            : resendCooldown > 0
              ? `Resend Email (${resendCooldown}s)`
              : 'Resend Verification Email'}
        </MythButton>
        <MythButton variant="white" size="portal" onClick={onBackToSignIn}>
          Back to Sign In
        </MythButton>
      </div>
    </div>
  );
}
