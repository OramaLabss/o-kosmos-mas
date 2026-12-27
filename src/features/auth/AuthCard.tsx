import { useEffect, useState, type FormEvent } from 'react';
import type { AccountRole } from '../../core/types';
import { requestPasswordReset } from '../../services/accountServices';
import {
  resendVerificationEmail,
  signInWithEmail,
  signUpAdultAccount,
} from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import {
  isValidAdultBirthYear,
  isValidAdultMathAnswer,
  pickAdultQuestionIndex,
  type AuthMode,
} from './adultGateQuestions';
import { AuthRoleTabs } from './AuthRoleTabs';
import { AuthSignInForm } from './AuthSignInForm';
import { AuthSignUpForm } from './AuthSignUpForm';
import { ForgotPasswordCard } from './ForgotPasswordCard';
import { VerificationSentCard } from './VerificationSentCard';

const RESEND_COOLDOWN_SECS = 45;

interface AuthCardProps {
  role: AccountRole;
  onRoleChange: (nextRole: AccountRole) => void;
  mode: AuthMode;
  onModeChange: (nextMode: AuthMode) => void;
  inviteCodeField: string;
  onInviteCodeFieldChange: (value: string) => void;
  verificationEmail: string | null;
  onVerificationEmailChange: (email: string | null) => void;
  resetSentEmail: string | null;
  onResetSentEmailChange: (email: string | null) => void;
  onAuthSuccess: (actualRole: AccountRole | null) => void;
}

export function AuthCard({
  role,
  onRoleChange,
  mode,
  onModeChange,
  inviteCodeField,
  onInviteCodeFieldChange,
  verificationEmail,
  onVerificationEmailChange,
  resetSentEmail,
  onResetSentEmailChange,
  onAuthSuccess,
}: AuthCardProps) {
  const setAuthSession = usePlatformStore((s) => s.setAuthSession);

  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [birthYearInput, setBirthYearInput] = useState<string>('');
  const [adultQuestionIdx, setAdultQuestionIdx] = useState<number>(() => pickAdultQuestionIndex());
  const [adultAnswerInput, setAdultAnswerInput] = useState<string>('');
  const [gdprAccepted, setGdprAccepted] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [resending, setResending] = useState<boolean>(false);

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

  const handleRoleSelect = (nextRole: AccountRole) => {
    onRoleChange(nextRole);
    setFormError(null);
  };

  const handleModeSelect = (nextMode: AuthMode) => {
    onModeChange(nextMode);
    setFormError(null);
    onVerificationEmailChange(null);
    onResetSentEmailChange(null);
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
      onResetSentEmailChange(cleanEmail);
    } catch {
      setFormError('Could not send reset link. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFormError('Please enter your email address.');
      return;
    }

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
    if (!isValidAdultBirthYear(birthYearInput)) {
      setFormError(
        'Only adults (18+) can create a Mythiko Chorio account. Please ask a parent or guardian to sign up.',
      );
      return;
    }
    if (!isValidAdultMathAnswer(adultAnswerInput, adultQuestionIdx)) {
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
        onVerificationEmailChange(cleanEmail);
        setResendCooldown(RESEND_COOLDOWN_SECS);
        return;
      }

      if (res.user) {
        await setAuthSession(res.user);
        onAuthSuccess(usePlatformStore.getState().accountRole ?? role);
      }
    } catch {
      setFormError('Could not create account. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFormError('Please enter your email address.');
      return;
    }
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

      onAuthSuccess(actualRole);
    } catch {
      setFormError('Sign-in failed. Please check your connection and try again.');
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
    } catch {
      showToast({
        message: 'Could not resend email',
        subMessage: 'Please check your connection and try again.',
        tone: 'danger',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <section
      aria-label="Sign Up or Sign In"
      className="myth-panel-static rounded-[28px] p-5 sm:p-7 lg:col-span-6"
    >
      <AuthRoleTabs role={role} onRoleChange={handleRoleSelect} />

      {verificationEmail ? (
        <VerificationSentCard
          verificationEmail={verificationEmail}
          role={role}
          resendCooldown={resendCooldown}
          resending={resending}
          onResendEmail={handleResendEmail}
          onBackToSignIn={() => handleModeSelect('signin')}
        />
      ) : mode === 'forgot' ? (
        <ForgotPasswordCard
          role={role}
          email={email}
          onEmailChange={setEmail}
          resetSentEmail={resetSentEmail}
          formError={formError}
          submitting={submitting}
          onSubmit={handleForgotSubmit}
          onBackToSignIn={() => handleModeSelect('signin')}
        />
      ) : (
        <>
          <div className="mt-5 flex rounded-2xl border-2 border-aegean-border bg-aegean-mist p-1">
            <button
              type="button"
              onClick={() => handleModeSelect('signup')}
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
              onClick={() => handleModeSelect('signin')}
              className={`myth-tactile flex-1 rounded-xl px-4 py-2 text-[14px] font-black transition-colors ${
                mode === 'signin'
                  ? 'bg-aegean-cobalt text-cycladic-white shadow-[0_3px_0_#072F63]'
                  : 'bg-transparent text-aegean-navy-muted hover:text-aegean-navy'
              }`}
            >
              Sign In
            </button>
          </div>

          {mode === 'signup' ? (
            <AuthSignUpForm
              role={role}
              displayName={displayName}
              onDisplayNameChange={setDisplayName}
              email={email}
              onEmailChange={setEmail}
              password={password}
              onPasswordChange={setPassword}
              showPassword={showPassword}
              onToggleShowPassword={() => setShowPassword((prev) => !prev)}
              inviteCodeField={inviteCodeField}
              onInviteCodeFieldChange={onInviteCodeFieldChange}
              birthYearInput={birthYearInput}
              onBirthYearChange={setBirthYearInput}
              adultQuestionIdx={adultQuestionIdx}
              adultAnswerInput={adultAnswerInput}
              onAdultAnswerChange={setAdultAnswerInput}
              onRefreshAdultQuestion={handleRefreshAdultQuestion}
              gdprAccepted={gdprAccepted}
              onGdprAcceptedChange={setGdprAccepted}
              formError={formError}
              submitting={submitting}
              onSubmit={handleSignUpSubmit}
            />
          ) : (
            <AuthSignInForm
              role={role}
              email={email}
              onEmailChange={setEmail}
              password={password}
              onPasswordChange={setPassword}
              showPassword={showPassword}
              onToggleShowPassword={() => setShowPassword((prev) => !prev)}
              formError={formError}
              submitting={submitting}
              onForgotPassword={() => handleModeSelect('forgot')}
              onSubmit={handleSignInSubmit}
            />
          )}
        </>
      )}
    </section>
  );
}
