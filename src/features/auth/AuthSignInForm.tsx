import type { FormEvent } from 'react';
import { AlertTriangle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { AccountRole } from '../../core/types';

interface AuthSignInFormProps {
  role: AccountRole;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  formError: string | null;
  submitting: boolean;
  onForgotPassword: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function AuthSignInForm({
  role,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  formError,
  submitting,
  onForgotPassword,
  onSubmit,
}: AuthSignInFormProps) {
  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3.5" noValidate>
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
          Password
        </label>
        <div className="relative mt-1">
          <input
            id="auth-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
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
        <div className="mt-1.5 flex justify-end">
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-[13px] font-extrabold text-aegean-cobalt underline-offset-2 hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-olympus-gold"
          >
            Forgot password? • Ξέχασες τον κωδικό;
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
        icon={<ArrowRight className="h-4 w-4" />}
        className="mt-1 w-full"
      >
        {submitting ? 'Signing In...' : 'Sign In'}
      </MythButton>
    </form>
  );
}
