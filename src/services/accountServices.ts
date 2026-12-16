import { supabase } from '../lib/supabase';
import type { SchoolStaffMember, WeeklyQuest, WeeklyQuestType } from '../core/types';
import { isUuid } from './platformSupabase';

/**
 * Mythiko Chorio — Account Security, Weekly Quests & School Staff services (EU eu-west-3).
 * React-Native compatible: only `@supabase/supabase-js`; `window` access is guarded.
 */

function getOrigin(): string | undefined {
  if (typeof window === 'undefined' || !window.location?.origin) return undefined;
  return window.location.origin;
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  const clean = email.trim();
  if (!clean) return { ok: false, error: 'Please enter your email address.' };
  const origin = getOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(clean, {
    redirectTo: origin ? `${origin}/auth/reset` : undefined,
  });
  // Do not reveal whether the email exists (anti-enumeration); only surface transport/rate errors.
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateAccountPassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  if (newPassword.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Parent Gate PIN (bcrypt-hashed server-side; never stored on the client)
// ---------------------------------------------------------------------------

export interface ParentPinResult {
  ok: boolean;
  pinSet?: boolean;
  attemptsRemaining?: number;
  lockedUntil?: string | null;
  error?: string;
}

export async function fetchParentPinStatus(): Promise<ParentPinResult> {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  const { data, error } = await supabase.rpc('get_parent_pin_status');
  if (error) return { ok: false, error: error.message };
  return (data as ParentPinResult) ?? { ok: false };
}

export async function saveParentPin(newPin: string, currentPin?: string): Promise<ParentPinResult> {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  if (!/^\d{4}$/.test(newPin)) return { ok: false, error: 'PIN must be exactly 4 digits.' };
  const { data, error } = await supabase.rpc('set_parent_pin', {
    p_new_pin: newPin,
    p_current_pin: currentPin ?? null,
  });
  if (error) return { ok: false, error: error.message };
  return (data as ParentPinResult) ?? { ok: false };
}

export async function checkParentPin(pin: string): Promise<ParentPinResult> {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  const { data, error } = await supabase.rpc('verify_parent_pin', { p_pin: pin });
  if (error) return { ok: false, error: error.message };
  return (data as ParentPinResult) ?? { ok: false };
}

// ---------------------------------------------------------------------------
// Weekly Class Quests
// ---------------------------------------------------------------------------

function todayIsoDate(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function mapQuestRow(row: Record<string, unknown>): WeeklyQuest {
  return {
    id: row.id as string,
    classroomId: row.classroom_id as string,
    questType: row.quest_type as WeeklyQuestType,
    targetId: row.target_id as string,
    titleEl: row.title_el as string,
    titleEn: row.title_en as string,
    teacherNote: (row.teacher_note as string | null) ?? null,
    startsOn: row.starts_on as string,
    endsOn: row.ends_on as string,
    createdAt: row.created_at as string,
  };
}

/** Returns quests whose window has not ended yet (current + upcoming), soonest first. */
export async function fetchActiveWeeklyQuests(classroomId: string): Promise<WeeklyQuest[]> {
  if (!supabase || !isUuid(classroomId)) return [];
  const { data, error } = await supabase
    .from('class_weekly_quests')
    .select('*')
    .eq('classroom_id', classroomId)
    .gte('ends_on', todayIsoDate())
    .order('starts_on', { ascending: true })
    .limit(20);
  if (error || !data) return [];
  return data.map((r) => mapQuestRow(r as Record<string, unknown>));
}

export async function createCloudWeeklyQuest(input: {
  classroomId: string;
  createdByUserId: string;
  questType: WeeklyQuestType;
  targetId: string;
  titleEl: string;
  titleEn: string;
  teacherNote?: string;
  startsOn?: string;
  endsOn?: string;
}): Promise<{ ok: boolean; quest?: WeeklyQuest; error?: string }> {
  if (!supabase || !isUuid(input.classroomId) || !isUuid(input.createdByUserId)) {
    return { ok: false, error: 'Active cloud classroom required.' };
  }
  const payload: Record<string, unknown> = {
    classroom_id: input.classroomId,
    created_by_user_id: input.createdByUserId,
    quest_type: input.questType,
    target_id: input.targetId,
    title_el: input.titleEl.trim(),
    title_en: input.titleEn.trim(),
    teacher_note: input.teacherNote?.trim() || null,
  };
  if (input.startsOn) payload.starts_on = input.startsOn;
  if (input.endsOn) payload.ends_on = input.endsOn;

  const { data, error } = await supabase.from('class_weekly_quests').insert(payload).select('*').single();
  if (error || !data) return { ok: false, error: error?.message ?? 'Could not create weekly quest.' };
  return { ok: true, quest: mapQuestRow(data as Record<string, unknown>) };
}

export async function deleteCloudWeeklyQuest(questId: string): Promise<boolean> {
  if (!supabase || !isUuid(questId)) return false;
  const { error } = await supabase.from('class_weekly_quests').delete().eq('id', questId);
  return !error;
}

// ---------------------------------------------------------------------------
// School Staff (school_admin)
// ---------------------------------------------------------------------------

export async function fetchSchoolStaff(
  schoolId: string,
): Promise<{ ok: boolean; staff: SchoolStaffMember[]; error?: string }> {
  if (!supabase || !isUuid(schoolId)) return { ok: false, staff: [], error: 'Active school required.' };
  const { data, error } = await supabase.rpc('list_school_staff', { p_school_id: schoolId });
  if (error) return { ok: false, staff: [], error: error.message };
  const res = data as { ok?: boolean; staff?: SchoolStaffMember[]; error?: string } | null;
  if (!res?.ok) return { ok: false, staff: [], error: res?.error ?? 'Could not load staff.' };
  return { ok: true, staff: res.staff ?? [] };
}

export async function updateSchoolMemberStatus(
  schoolId: string,
  userId: string,
  status: 'active' | 'revoked',
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !isUuid(schoolId) || !isUuid(userId)) return { ok: false, error: 'Invalid staff member.' };
  const { data, error } = await supabase.rpc('set_school_member_status', {
    p_school_id: schoolId,
    p_user_id: userId,
    p_status: status,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; error?: string } | null;
  return { ok: Boolean(res?.ok), error: res?.error };
}
