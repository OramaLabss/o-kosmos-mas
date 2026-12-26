import { supabase } from '../lib/supabase';
import type {
  AdminDashboardData,
  SchoolAccessStatus,
  SchoolPlanTier,
} from '../core/types';
export {
  checkPlatformAdmin,
  resolveTeacherSchoolAccess,
  submitSchoolOnboardingRequest,
} from './schoolAccessService';

export async function fetchAdminDashboard(): Promise<{
  ok: boolean;
  data?: AdminDashboardData;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_list_dashboard');
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not load Platform Admin dashboard.' };
  }
  const payload = data as {
    ok?: boolean;
    summary?: AdminDashboardData['summary'];
    schools?: AdminDashboardData['schools'];
    requests?: AdminDashboardData['requests'];
    parents?: AdminDashboardData['parents'];
    error?: string;
  };
  if (!payload.ok || !payload.summary) {
    return { ok: false, error: payload.error ?? 'Platform admin access required.' };
  }
  return {
    ok: true,
    data: {
      summary: payload.summary,
      schools: payload.schools ?? [],
      requests: payload.requests ?? [],
      parents: payload.parents ?? [],
    },
  };
}

export async function adminCreateSchool(params: {
  name: string;
  countryCode?: string;
  accessStatus?: SchoolAccessStatus;
  planTier?: SchoolPlanTier;
  allowedDomains?: string[];
  allowedEmails?: string[];
  maxTeachers?: number | null;
  maxStudents?: number | null;
  adminNotes?: string | null;
}): Promise<{ ok: boolean; schoolId?: string; teacherJoinCode?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_create_school', {
    p_name: params.name.trim(),
    p_country_code: params.countryCode ?? 'GB',
    p_access_status: params.accessStatus ?? 'active',
    p_plan_tier: params.planTier ?? 'pilot',
    p_allowed_domains: params.allowedDomains ?? [],
    p_allowed_emails: params.allowedEmails ?? [],
    p_max_teachers: params.maxTeachers ?? null,
    p_max_students: params.maxStudents ?? null,
    p_admin_notes: params.adminNotes?.trim() || null,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not create school.' };
  }
  const payload = data as {
    ok?: boolean;
    schoolId?: string;
    teacherJoinCode?: string;
    error?: string;
  };
  if (!payload.ok) return { ok: false, error: payload.error ?? 'Could not create school.' };
  return {
    ok: true,
    schoolId: payload.schoolId,
    teacherJoinCode: payload.teacherJoinCode,
  };
}

export async function adminUpdateSchool(params: {
  schoolId: string;
  name?: string;
  countryCode?: string;
  accessStatus?: SchoolAccessStatus;
  planTier?: SchoolPlanTier;
  allowedDomains?: string[];
  maxTeachers?: number | null;
  maxStudents?: number | null;
  clearMaxTeachers?: boolean;
  clearMaxStudents?: boolean;
  adminNotes?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_update_school', {
    p_school_id: params.schoolId,
    p_name: params.name ?? null,
    p_country_code: params.countryCode ?? null,
    p_access_status: params.accessStatus ?? null,
    p_plan_tier: params.planTier ?? null,
    p_allowed_domains: params.allowedDomains ?? null,
    p_max_teachers: params.maxTeachers ?? null,
    p_max_students: params.maxStudents ?? null,
    p_clear_max_teachers: Boolean(params.clearMaxTeachers),
    p_clear_max_students: Boolean(params.clearMaxStudents),
    p_admin_notes: params.adminNotes ?? null,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not update school.' };
  }
  const payload = data as { ok?: boolean; error?: string };
  if (!payload.ok) return { ok: false, error: payload.error ?? 'Could not update school.' };
  return { ok: true };
}

export async function adminAddSchoolEmail(params: {
  schoolId: string;
  email: string;
  role?: 'school_admin' | 'teacher';
}): Promise<{ ok: boolean; linkedExistingUser?: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_add_school_email', {
    p_school_id: params.schoolId,
    p_email: params.email.trim().toLowerCase(),
    p_role: params.role ?? 'teacher',
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not add teacher email.' };
  }
  const payload = data as { ok?: boolean; linkedExistingUser?: boolean; error?: string };
  if (!payload.ok) return { ok: false, error: payload.error ?? 'Could not add teacher email.' };
  return { ok: true, linkedExistingUser: Boolean(payload.linkedExistingUser) };
}

export async function adminRemoveSchoolEmail(params: {
  schoolId: string;
  emailId: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_remove_school_email', {
    p_school_id: params.schoolId,
    p_email_id: params.emailId,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not remove email.' };
  }
  const payload = data as { ok?: boolean; error?: string };
  if (!payload.ok) return { ok: false, error: payload.error ?? 'Could not remove email.' };
  return { ok: true };
}

export async function adminReviewSchoolRequest(params: {
  requestId: string;
  decision: 'approved' | 'declined';
  accessStatus?: SchoolAccessStatus;
  planTier?: SchoolPlanTier;
  allowedDomains?: string[] | null;
  maxTeachers?: number | null;
  maxStudents?: number | null;
  adminNotes?: string | null;
}): Promise<{ ok: boolean; status?: string; schoolId?: string; teacherJoinCode?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_review_school_request', {
    p_request_id: params.requestId,
    p_decision: params.decision,
    p_access_status: params.accessStatus ?? 'active',
    p_plan_tier: params.planTier ?? 'pilot',
    p_allowed_domains: params.allowedDomains ?? null,
    p_max_teachers: params.maxTeachers ?? null,
    p_max_students: params.maxStudents ?? null,
    p_admin_notes: params.adminNotes?.trim() || null,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not review onboarding request.' };
  }
  const payload = data as {
    ok?: boolean;
    status?: string;
    schoolId?: string;
    teacherJoinCode?: string;
    error?: string;
  };
  if (!payload.ok) return { ok: false, error: payload.error ?? 'Could not review request.' };
  return {
    ok: true,
    status: payload.status,
    schoolId: payload.schoolId,
    teacherJoinCode: payload.teacherJoinCode,
  };
}

export interface AdminAppErrorLog {
  id: string;
  severity: 'warning' | 'error' | 'critical';
  action: string;
  route: string | null;
  userId: string | null;
  userEmail: string | null;
  userRole: string | null;
  errorCode: string | null;
  errorMessage: string;
  appVersion?: string | null;
  context: Record<string, unknown>;
  userAgent: string | null;
  status: 'open' | 'acknowledged' | 'resolved';
  resolvedAt: string | null;
  createdAt: string;
}

export async function fetchAdminErrors(
  status: 'all' | 'open' | 'acknowledged' | 'resolved' = 'all',
  limit = 100,
): Promise<{ ok: boolean; openCount: number; errors: AdminAppErrorLog[]; error?: string }> {
  if (!supabase) return { ok: false, openCount: 0, errors: [], error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_list_errors', {
    p_status: status,
    p_limit: limit,
  });
  if (error || !data) {
    return { ok: false, openCount: 0, errors: [], error: error?.message ?? 'Could not load error logs.' };
  }
  const payload = data as {
    ok?: boolean;
    openCount?: number;
    errors?: AdminAppErrorLog[];
    error?: string;
  };
  if (!payload.ok) {
    return { ok: false, openCount: 0, errors: [], error: payload.error ?? 'Could not load error logs.' };
  }
  return {
    ok: true,
    openCount: payload.openCount ?? 0,
    errors: payload.errors ?? [],
  };
}

export async function adminUpdateErrorStatus(
  errorId: string,
  status: 'open' | 'acknowledged' | 'resolved',
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_update_error_status', {
    p_error_id: errorId,
    p_status: status,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not update error status.' };
  }
  const payload = data as { ok?: boolean; error?: string };
  if (!payload.ok) return { ok: false, error: payload.error ?? 'Could not update error status.' };
  return { ok: true };
}
