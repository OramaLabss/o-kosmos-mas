import { supabase } from '../../lib/supabase';
import type { AccountRole } from '../../core/types';
import { reportAppError } from '../errorReporter';

export interface AuthSessionSummary {
  userId: string;
  email: string;
}

export async function getCurrentAuthSession(): Promise<AuthSessionSummary | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user;
    if (!user) return null;
    return { userId: user.id, email: user.email ?? '' };
  } catch (error) {
    reportAppError({
      action: 'get_current_auth_session',
      error,
      severity: 'warning',
    });
    return null;
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ ok: boolean; user?: AuthSessionSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const cleanEmail = (typeof email === 'string' ? email : '').trim();
  if (!cleanEmail) return { ok: false, error: 'Please enter your email address.' };

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error || !data?.user) {
      return { ok: false, error: error?.message ?? 'Sign-in failed.' };
    }
    return { ok: true, user: { userId: data.user.id, email: data.user.email ?? cleanEmail } };
  } catch (error) {
    reportAppError({
      action: 'sign_in_with_email',
      error,
      severity: 'warning',
    });
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Sign-in failed.',
    };
  }
}

function getAuthCallbackUrl(): string | undefined {
  if (typeof window === 'undefined' || !window.location?.origin) return undefined;
  return `${window.location.origin}/auth/callback`;
}

export async function signUpAdultAccount(params: {
  email: string;
  password: string;
  displayName: string;
  role: AccountRole;
  gdprConsentAccepted: boolean;
  pendingInviteCode?: string | null;
}): Promise<{ ok: boolean; needsConfirmation?: boolean; user?: AuthSessionSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  if (!params.gdprConsentAccepted) {
    return { ok: false, error: 'EU GDPR parental/educator consent is required.' };
  }

  const cleanEmail = (typeof params.email === 'string' ? params.email : '').trim();
  if (!cleanEmail) {
    return { ok: false, error: 'Please enter your email address.' };
  }

  const cleanName =
    (typeof params.displayName === 'string' ? params.displayName : '').trim() ||
    (params.role === 'teacher' ? 'Teacher' : 'Parent');
  const cleanInvite = params.pendingInviteCode?.trim().toUpperCase() || null;

  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: {
        emailRedirectTo: getAuthCallbackUrl(),
        data: {
          role: params.role,
          display_name: cleanName,
          pending_invite_code: cleanInvite,
          gdpr_consent_accepted: true,
          gdpr_policy_version: 'v1.0',
        },
      },
    });

    if (error) return { ok: false, error: error.message };
    if (!data?.user) return { ok: false, error: 'Could not create account.' };

    // Supabase returns an empty identities array when the email is already registered (anti-enumeration)
    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        ok: false,
        error: 'An account with this email already exists. Please sign in or use a separate email.',
      };
    }

    if (!data.session) {
      return {
        ok: true,
        needsConfirmation: true,
        user: { userId: data.user.id, email: data.user.email ?? cleanEmail },
      };
    }

    const boot = await ensureAdultBootstrap(data.user.id, cleanName, params.role);
    if (!boot.ok) {
      return { ok: false, error: boot.error };
    }

    return {
      ok: true,
      user: { userId: data.user.id, email: data.user.email ?? cleanEmail },
    };
  } catch (error) {
    reportAppError({
      action: 'sign_up_adult_account',
      error,
      severity: 'error',
      userRole: params.role,
    });
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not create account.',
    };
  }
}

export async function resendVerificationEmail(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const clean = (typeof email === 'string' ? email : '').trim();
  if (!clean) return { ok: false, error: 'Please enter your email address.' };

  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: clean,
      options: {
        emailRedirectTo: getAuthCallbackUrl(),
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (error) {
    reportAppError({
      action: 'resend_verification_email',
      error,
      severity: 'warning',
    });
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not resend verification email.',
    };
  }
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch (error) {
    reportAppError({
      action: 'sign_out_account',
      error,
      severity: 'warning',
    });
  }
}

type EnsureAdultBootstrapResult = {
  ok: boolean;
  familyId: string | null;
  role: AccountRole;
  error?: string;
};

const inFlightBootstraps = new Map<string, Promise<EnsureAdultBootstrapResult>>();

function isDuplicateFamilyOwnerError(error: { code?: string; message?: string }): boolean {
  return (
    error.code === '23505' ||
    (typeof error.message === 'string' && error.message.includes('families_owner_user_id_key'))
  );
}

async function runAdultBootstrap(
  client: NonNullable<typeof supabase>,
  cleanUserId: string,
  cleanName: string,
  role: AccountRole,
): Promise<EnsureAdultBootstrapResult> {
  try {
    const { error: memError } = await client.from('app_memberships').upsert(
      {
        user_id: cleanUserId,
        app_id: role === 'teacher' ? 'teacher_portal' : 'mythiko_chorio',
        role,
        display_name: cleanName,
      },
      { onConflict: 'user_id,app_id,role' },
    );

    if (memError) {
      if (memError.message.includes('SEPARATE_ACCOUNT_REQUIRED')) {
        return {
          ok: false,
          familyId: null,
          role,
          error:
            'This email is already registered under the other account type. Please use a separate email (school email for Teacher, personal email for Parent).',
        };
      }
      reportAppError({
        action: 'ensure_adult_bootstrap_membership',
        error: memError,
        severity: 'error',
        userRole: role,
      });
      return { ok: false, familyId: null, role, error: memError.message };
    }

    if (role === 'parent') {
      const { data: existingFamily } = await client
        .from('families')
        .select('id')
        .eq('owner_user_id', cleanUserId)
        .maybeSingle();

      if (existingFamily?.id) {
        return { ok: true, familyId: existingFamily.id as string, role };
      }

      const { data: created, error: famErr } = await client
        .from('families')
        .insert({
          owner_user_id: cleanUserId,
          parent_name: cleanName,
        })
        .select('id')
        .single();

      if (famErr) {
        if (isDuplicateFamilyOwnerError(famErr)) {
          const { data: racedFamily } = await client
            .from('families')
            .select('id')
            .eq('owner_user_id', cleanUserId)
            .maybeSingle();
          if (racedFamily?.id) {
            return { ok: true, familyId: racedFamily.id as string, role };
          }
        }
        reportAppError({
          action: 'ensure_adult_bootstrap_family',
          error: famErr,
          severity: 'error',
          userRole: 'parent',
        });
        return { ok: false, familyId: null, role, error: famErr.message };
      }

      if (created?.id) {
        await client.from('parent_consents').insert({
          family_id: created.id,
          consent_type: 'family_account',
          policy_version: 'v1.0',
        });
        return { ok: true, familyId: created.id as string, role };
      }
    }

    return { ok: true, familyId: null, role };
  } catch (error) {
    reportAppError({
      action: 'ensure_adult_bootstrap',
      error,
      severity: 'error',
      userRole: role,
    });
    return {
      ok: false,
      familyId: null,
      role,
      error: error instanceof Error ? error.message : 'Account setup failed.',
    };
  }
}

export async function ensureAdultBootstrap(
  userId: string,
  displayName: string,
  role: AccountRole,
): Promise<EnsureAdultBootstrapResult> {
  if (!supabase) return { ok: false, familyId: null, role, error: 'Supabase not configured.' };
  const client = supabase;
  const cleanUserId = (typeof userId === 'string' ? userId : '').trim();
  if (!cleanUserId) {
    return { ok: false, familyId: null, role, error: 'Valid user ID is required.' };
  }
  const cleanName =
    (typeof displayName === 'string' ? displayName : '').trim() ||
    (role === 'teacher' ? 'Teacher' : 'Parent');

  const key = `${cleanUserId}:${role}`;
  const existing = inFlightBootstraps.get(key);
  if (existing) return existing;

  const task = runAdultBootstrap(client, cleanUserId, cleanName, role).finally(() => {
    if (inFlightBootstraps.get(key) === task) {
      inFlightBootstraps.delete(key);
    }
  });
  inFlightBootstraps.set(key, task);
  return task;
}
