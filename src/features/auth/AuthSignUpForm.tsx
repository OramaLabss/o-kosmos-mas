import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { AccountRole } from '../../core/types';
import { AdultGateChallengeCard } from './AdultGateChallengeCard';

interface AuthSignUpFormProps {
  role: AccountRole;
  displayName: string;
  onDisplayNameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  inviteCodeField: string;
  onInviteCodeFieldChange: (value: string) => void;
  birthYearInput: string;
  onBirthYearChange: (value: string) => void;
  adultQuestionIdx: number;
  adultAnswerInput: string;
  onAdultAnswerChange: (value: string) => void;
  onRefreshAdultQuestion: () => void;
  gdprAccepted: boolean;
  onGdprAcceptedChange: (accepted: boolean) => void;
  formError: string | null;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
}

export function AuthSignUpForm({
  role,
  displayName,
  onDisplayNameChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  inviteCodeField,
  onInviteCodeFieldChange,
  birthYearInput,
  onBirthYearChange,
  adultQuestionIdx,
  adultAnswerInput,
  onAdultAnswerChange,
  onRefreshAdultQuestion,
  gdprAccepted,
  onGdprAcceptedChange,
  formError,
  submitting,
  onSubmit,
}: AuthSignUpFormProps) {
  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3.5" noValidate>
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
          onChange={(e) => onDisplayNameChange(e.target.value)}
          placeholder={role === 'teacher' ? 'e.g. Ms. Eleni Papadopoulou' : 'e.g. Maria Nikou'}
          className="mt-1 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="auth-email" className="block text-[13px] font-extrabold text-aegean-navy">
          {role === 'teacher' ? 'School Email' : 'Personal Email'}
        </label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder={role === 'teacher' ? 'teacher@greekschool.org' : 'parent@example.com'}
          className="mt-1 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="auth-password"
          className="block text-[13px] font-extrabold text-aegean-navy"
        >
          Password (min. 6 characters)
        </label>
        <div className="relative mt-1">
          <input
            id="auth-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border-2 border-aegean-border bg-aegean-mist py-2.5 pl-3.5 pr-11 text-[15px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
          />
          <button
            type="button"
            onClick={onToggleShowPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-aegean-navy-muted hover:text-aegean-navy"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {role === 'parent' ? (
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
            onChange={(e) => onInviteCodeFieldChange(e.target.value.toUpperCase())}
            placeholder="e.g. MYT-4821 or INV-XXXXX"
            className="mt-1 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-extrabold uppercase tracking-wider text-aegean-navy placeholder:font-bold placeholder:normal-case placeholder:tracking-normal placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
          />
        </div>
      ) : null}

      <AdultGateChallengeCard
        birthYearInput={birthYearInput}
        onBirthYearChange={onBirthYearChange}
        adultQuestionIdx={adultQuestionIdx}
        adultAnswerInput={adultAnswerInput}
        onAdultAnswerChange={onAdultAnswerChange}
        onRefreshQuestion={onRefreshAdultQuestion}
      />

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border-2 border-aegean-border bg-aegean-mist/70 p-3 text-[12.5px] font-bold leading-snug text-aegean-navy">
        <input
          type="checkbox"
          checked={gdprAccepted}
          onChange={(e) => onGdprAcceptedChange(e.target.checked)}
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
          <Link to="/terms" className="underline text-aegean-cobalt hover:text-aegean-cobalt-dark">
            Terms of Use
          </Link>
          .
        </span>
      </label>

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
          ? 'Creating Account...'
          : role === 'teacher'
            ? 'Create Teacher Account'
            : 'Create Parent Account'}
      </MythButton>
    </form>
  );
}
