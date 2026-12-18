import { supabase } from '../../lib/supabase';
import { CURRICULUM_LEVELS } from '../../core/levelRelease';
import type {
  ClassLevelRelease,
  Classroom,
  InvitePreview,
  ParentInviteSummary,
  ReleaseStatus,
  SchoolSummary,
} from '../../core/types';
import { isUuid } from './shared';

const ALLOWED_SCHOOL_LOGO_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_SCHOOL_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

export async function uploadSchoolLogoFile(
  userId: string,
  file: File,
): Promise<{ ok: boolean; publicUrl?: string; error?: string }> {
  if (!supabase || !isUuid(userId)) {
    return { ok: false, error: 'Sign in to an EU Teacher account to upload a school logo.' };
  }
  if (!ALLOWED_SCHOOL_LOGO_MIME.has(file.type)) {
    return { ok: false, error: 'Please upload a PNG, JPG, or WebP image.' };
  }
  if (file.size > MAX_SCHOOL_LOGO_BYTES) {
    return { ok: false, error: 'School logo must be 2 MB or smaller.' };
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${userId}/school-logo-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('school-logos')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    return { ok: false, error: uploadError.message };
  }

  const { data } = supabase.storage.from('school-logos').getPublicUrl(filePath);
  if (!data?.publicUrl) {
    return { ok: false, error: 'Logo uploaded, but public URL could not be resolved.' };
  }
  return { ok: true, publicUrl: data.publicUrl };
}

export async function createCloudSchool(params: {
  schoolName: string;
  countryCode?: string;
  logoUrl?: string | null;
}): Promise<{ ok: boolean; school?: SchoolSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('create_school_and_membership', {
    p_school_name: params.schoolName.trim(),
    p_country_code: (params.countryCode ?? 'GB').trim().toUpperCase() || 'GB',
    p_logo_url: params.logoUrl?.trim() || null,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; school?: SchoolSummary; error?: string } | null;
  if (!res?.ok || !res.school) {
    return { ok: false, error: res?.error ?? 'Could not create school.' };
  }
  return { ok: true, school: res.school };
}

export async function updateCloudSchoolBranding(params: {
  schoolId: string;
  schoolName?: string;
  logoUrl?: string | null;
  clearLogo?: boolean;
}): Promise<{ ok: boolean; school?: SchoolSummary; error?: string }> {
  if (!supabase || !isUuid(params.schoolId)) {
    return { ok: false, error: 'Active school required.' };
  }
  const { data, error } = await supabase.rpc('update_school_branding', {
    p_school_id: params.schoolId,
    p_school_name: params.schoolName?.trim() || null,
    p_logo_url: params.logoUrl?.trim() || null,
    p_clear_logo: Boolean(params.clearLogo),
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; school?: SchoolSummary; error?: string } | null;
  if (!res?.ok || !res.school) {
    return { ok: false, error: res?.error ?? 'Could not update school branding.' };
  }
  return { ok: true, school: res.school };
}

export async function joinCloudSchoolByCode(
  joinCode: string,
): Promise<{ ok: boolean; school?: SchoolSummary; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('join_school_by_code', {
    p_join_code: joinCode.trim().toUpperCase(),
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; school?: SchoolSummary; error?: string } | null;
  if (!res?.ok || !res.school) {
    return { ok: false, error: res?.error ?? 'School join code not found.' };
  }
  return { ok: true, school: res.school };
}

export async function previewCloudClassInvite(code: string): Promise<InvitePreview> {
  if (!supabase) return { ok: false, error: 'Cloud service unavailable.' };
  const clean = code.trim().toUpperCase();
  if (clean.length < 3) return { ok: false, error: 'Please enter a valid class or invite code.' };
  const { data, error } = await supabase.rpc('preview_class_invite', {
    p_code: clean,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as InvitePreview | null;
  return res ?? { ok: false, error: 'Invite code not found.' };
}

export async function createCloudParentInvite(params: {
  classroomId: string;
  schoolId?: string | null;
  createdByUserId: string;
  invitedEmail?: string;
  childHintName?: string;
}): Promise<{ ok: boolean; invite?: ParentInviteSummary; error?: string }> {
  if (!supabase || !isUuid(params.classroomId) || !isUuid(params.createdByUserId)) {
    return { ok: false, error: 'Active cloud classroom required.' };
  }

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const inviteCode = `INV-${suffix}`;

  const { data, error } = await supabase
    .from('parent_invites')
    .insert({
      classroom_id: params.classroomId,
      school_id: params.schoolId && isUuid(params.schoolId) ? params.schoolId : null,
      invite_code: inviteCode,
      invited_email: params.invitedEmail?.trim() || null,
      child_hint_name: params.childHintName?.trim() || null,
      created_by_user_id: params.createdByUserId,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not create parent invite.' };
  }

  return {
    ok: true,
    invite: {
      id: data.id as string,
      classroomId: data.classroom_id as string,
      schoolId: (data.school_id as string | null) ?? null,
      inviteCode: data.invite_code as string,
      invitedEmail: (data.invited_email as string | null) ?? null,
      childHintName: (data.child_hint_name as string | null) ?? null,
      expiresAt: data.expires_at as string,
      redeemedAt: (data.redeemed_at as string | null) ?? null,
      redeemedChildId: (data.redeemed_child_id as string | null) ?? null,
    },
  };
}

export async function createCloudTeacherClassroom(params: {
  teacherUserId: string;
  schoolId?: string | null;
  schoolName: string;
  schoolLogoUrl?: string | null;
  className: string;
  teacherDisplayName: string;
  classCode?: string;
}): Promise<{ ok: boolean; classroom?: Classroom; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i += 1) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  const code = (params.classCode?.trim() || `MYT-${rand}`).toUpperCase();

  const { data: created, error } = await supabase
    .from('classrooms')
    .insert({
      teacher_user_id: params.teacherUserId,
      school_id: params.schoolId && isUuid(params.schoolId) ? params.schoolId : null,
      school_name: params.schoolName.trim() || 'My Greek School',
      class_name: params.className.trim() || 'Year 1',
      teacher_display_name: params.teacherDisplayName.trim() || 'Teacher',
      class_code: code,
      active_term: 1,
    })
    .select('*')
    .single();

  if (error || !created) {
    return { ok: false, error: error?.message ?? 'Failed to create classroom' };
  }

  const releaseRows = CURRICULUM_LEVELS.map((lvl) => ({
    classroom_id: created.id as string,
    level_id: lvl.id,
    status: lvl.termNumber === 1 ? 'unlocked' : 'locked',
    release_at: null,
  }));
  await supabase.from('class_level_releases').insert(releaseRows);

  const releases: Record<string, ClassLevelRelease> = {};
  for (const r of releaseRows) {
    releases[r.level_id] = {
      levelId: r.level_id,
      status: r.status as ReleaseStatus,
      releaseAt: null,
      dueAt: null,
      completedCount: 0,
      playingCount: 0,
    };
  }

  return {
    ok: true,
    classroom: {
      id: created.id as string,
      schoolId: (created.school_id as string | null) ?? null,
      schoolName: created.school_name as string,
      schoolLogoUrl: params.schoolLogoUrl ?? null,
      className: created.class_name as string,
      teacherDisplayName: created.teacher_display_name as string,
      classCode: created.class_code as string,
      activeTerm: (created.active_term as 1 | 2 | 3) ?? 1,
      totalStudents: 0,
      connectedFamilies: 0,
      releases,
      students: [],
    },
  };
}
