import { supabase } from '../../lib/supabase';
import type { AccountRole } from '../../core/types';

export interface AuthSessionSummary {
  userId: string;
  email: string;
}

export async function getCurrentAuthSession(): Promise<AuthSessionSummary | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  return { userId: user.id, email: user.email ?? '' };
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ ok: boolean; user?: AuthSessionSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error || !data.user) {
    return { ok: false, error: error?.message ?? 'Sign-in failed.' };
  }
  return { ok: true, user: { userId: data.user.id, email: data.user.email ?? email.trim() } };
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

  const cleanName = params.displayName.trim() || (params.role === 'teacher' ? 'Teacher' : 'Parent');
  const cleanInvite = params.pendingInviteCode?.trim().toUpperCase() || null;

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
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
  if (!data.user) return { ok: false, error: 'Could not create account.' };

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
      user: { userId: data.user.id, email: data.user.email ?? params.email.trim() },
    };
  }

  const boot = await ensureAdultBootstrap(data.user.id, cleanName, params.role);
  if (!boot.ok) {
    return { ok: false, error: boot.error };
  }

  return {
    ok: true,
    user: { userId: data.user.id, email: data.user.email ?? params.email.trim() },
  };
}

export async function resendVerificationEmail(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const clean = email.trim();
  if (!clean) return { ok: false, error: 'Please enter your email address.' };
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: clean,
    options: {
      emailRedirectTo: getAuthCallbackUrl(),
    },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function ensureAdultBootstrap(
  userId: string,
  displayName: string,
  role: AccountRole,
): Promise<{ ok: boolean; familyId: string | null; role: AccountRole; error?: string }> {
  if (!supabase) return { ok: false, familyId: null, role, error: 'Supabase not configured.' };

  const { error: memError } = await supabase.from('app_memberships').upsert(
    {
      user_id: userId,
      app_id: role === 'teacher' ? 'teacher_portal' : 'mythiko_chorio',
      role,
      display_name: displayName.trim() || (role === 'teacher' ? 'Teacher' : 'Parent'),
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
    return { ok: false, familyId: null, role, error: memError.message };
  }

  if (role === 'parent') {
    const { data: existingFamily } = await supabase
      .from('families')
      .select('id')
      .eq('owner_user_id', userId)
      .maybeSingle();

    if (existingFamily?.id) {
      return { ok: true, familyId: existingFamily.id as string, role };
    }

    const { data: created, error: famErr } = await supabase
      .from('families')
      .insert({
        owner_user_id: userId,
        parent_name: displayName.trim() || 'Parent',
      })
      .select('id')
      .single();

    if (famErr) {
      return { ok: false, familyId: null, role, error: famErr.message };
    }

    if (created?.id) {
      await supabase.from('parent_consents').insert({
        family_id: created.id,
        consent_type: 'family_account',
        policy_version: 'v1.0',
      });
      return { ok: true, familyId: created.id as string, role };
    }
  }

  return { ok: true, familyId: null, role };
}
