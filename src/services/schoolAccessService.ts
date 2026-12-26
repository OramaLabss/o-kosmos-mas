import { supabase } from '../lib/supabase';
import type { SchoolOnboardingRequest, SchoolSummary } from '../core/types';

export async function checkPlatformAdmin(): Promise<{ isAdmin: boolean; email: string | null }> {
  if (!supabase) return { isAdmin: false, email: null };
  const { data, error } = await supabase.rpc('check_platform_admin');
  if (error || !data) return { isAdmin: false, email: null };
  const payload = data as { ok?: boolean; isAdmin?: boolean; email?: string | null };
  return {
    isAdmin: Boolean(payload.isAdmin),
    email: payload.email ?? null,
  };
}

export async function resolveTeacherSchoolAccess(): Promise<{
  ok: boolean;
  matched: boolean;
  autoLinked?: boolean;
  school?: SchoolSummary | null;
  pendingRequest?: SchoolOnboardingRequest | null;
  code?: string;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, matched: false, error: 'Supabase not configured.' };
  }
  const { data, error } = await supabase.rpc('resolve_teacher_school_access');
  if (error || !data) {
    return { ok: false, matched: false, error: error?.message ?? 'Could not check school access.' };
  }
  const payload = data as {
    ok?: boolean;
    matched?: boolean;
    autoLinked?: boolean;
    school?: SchoolSummary | null;
    pendingRequest?: SchoolOnboardingRequest | null;
    code?: string;
    error?: string;
  };
  if (!payload.ok) {
    return {
      ok: false,
      matched: false,
      code: payload.code,
      error: payload.error ?? 'Could not resolve school access.',
    };
  }
  return {
    ok: true,
    matched: Boolean(payload.matched),
    autoLinked: Boolean(payload.autoLinked),
    school: payload.school ?? null,
    pendingRequest: payload.pendingRequest ?? null,
  };
}

export async function submitSchoolOnboardingRequest(params: {
  schoolName: string;
  countryCode?: string;
  requestedDomain?: string | null;
  estimatedTeachers?: number | null;
  estimatedStudents?: number | null;
  notes?: string | null;
}): Promise<{ ok: boolean; request?: SchoolOnboardingRequest; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('request_school_onboarding', {
    p_school_name: params.schoolName.trim(),
    p_country_code: params.countryCode ?? 'GB',
    p_requested_domain: params.requestedDomain?.trim() || null,
    p_estimated_teachers: params.estimatedTeachers ?? null,
    p_estimated_students: params.estimatedStudents ?? null,
    p_notes: params.notes?.trim() || null,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not submit onboarding request.' };
  }
  const payload = data as { ok?: boolean; request?: SchoolOnboardingRequest; error?: string };
  if (!payload.ok || !payload.request) {
    return { ok: false, error: payload.error ?? 'Could not submit onboarding request.' };
  }
  return { ok: true, request: payload.request };
}
