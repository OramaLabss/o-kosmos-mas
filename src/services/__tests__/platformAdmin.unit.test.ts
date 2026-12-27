import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRpc = vi.fn<
  (fn: string, params?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>
>();

const supabaseState = vi.hoisted(() => ({
  current: null as { rpc: typeof mockRpc } | null,
}));

vi.mock('../../lib/supabase', () => ({
  get supabase() {
    return supabaseState.current;
  },
}));

vi.mock('../schoolAccessService', () => ({
  checkPlatformAdmin: vi.fn<() => Promise<{ isAdmin: boolean; email: string | null }>>(),
  resolveTeacherSchoolAccess: vi.fn<() => Promise<{ ok: boolean; matched: boolean }>>(),
  submitSchoolOnboardingRequest: vi.fn<() => Promise<{ ok: boolean }>>(),
}));

import {
  adminAddSchoolEmail,
  adminCreateSchool,
  adminRemoveSchoolEmail,
  adminReviewSchoolRequest,
  adminUpdateErrorStatus,
  adminUpdateSchool,
  checkPlatformAdmin,
  fetchAdminDashboard,
  fetchAdminErrors,
  resolveTeacherSchoolAccess,
  submitSchoolOnboardingRequest,
} from '../platformAdmin';

describe('platformAdmin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabaseState.current = { rpc: mockRpc };
  });

  it('re-exports schoolAccessService helpers', () => {
    expect(typeof checkPlatformAdmin).toBe('function');
    expect(typeof resolveTeacherSchoolAccess).toBe('function');
    expect(typeof submitSchoolOnboardingRequest).toBe('function');
  });

  it('returns Supabase not configured for all admin RPCs when supabase is null', async () => {
    supabaseState.current = null;
    expect(await fetchAdminDashboard()).toEqual({ ok: false, error: 'Supabase not configured.' });
    expect(await adminCreateSchool({ name: 'X' })).toEqual({ ok: false, error: 'Supabase not configured.' });
    expect(await adminUpdateSchool({ schoolId: 's1' })).toEqual({ ok: false, error: 'Supabase not configured.' });
    expect(await adminAddSchoolEmail({ schoolId: 's1', email: 'a@b.c' })).toEqual({
      ok: false,
      error: 'Supabase not configured.',
    });
    expect(await adminRemoveSchoolEmail({ schoolId: 's1', emailId: 'e1' })).toEqual({
      ok: false,
      error: 'Supabase not configured.',
    });
    expect(await adminReviewSchoolRequest({ requestId: 'r1', decision: 'approved' })).toEqual({
      ok: false,
      error: 'Supabase not configured.',
    });
    expect(await fetchAdminErrors()).toEqual({
      ok: false,
      openCount: 0,
      errors: [],
      error: 'Supabase not configured.',
    });
    expect(await adminUpdateErrorStatus('err1', 'resolved')).toEqual({
      ok: false,
      error: 'Supabase not configured.',
    });
  });

  it('fetchAdminDashboard handles error, null, unauthorized, and success', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Boom' } });
    expect(await fetchAdminDashboard()).toEqual({ ok: false, error: 'Boom' });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await fetchAdminDashboard()).toEqual({
      ok: false,
      error: 'Could not load Platform Admin dashboard.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await fetchAdminDashboard()).toEqual({ ok: false, error: 'Platform admin access required.' });

    mockRpc.mockResolvedValueOnce({ data: { ok: false, error: 'Denied' }, error: null });
    expect(await fetchAdminDashboard()).toEqual({ ok: false, error: 'Denied' });

    const summary = { schools: 1 };
    mockRpc.mockResolvedValueOnce({ data: { ok: true, summary }, error: null });
    expect(await fetchAdminDashboard()).toEqual({
      ok: true,
      data: { summary, schools: [], requests: [], parents: [] },
    });

    mockRpc.mockResolvedValueOnce({
      data: { ok: true, summary, schools: [{ id: 's1' }], requests: [{ id: 'r1' }], parents: [{ id: 'p1' }] },
      error: null,
    });
    expect(await fetchAdminDashboard()).toEqual({
      ok: true,
      data: { summary, schools: [{ id: 's1' }], requests: [{ id: 'r1' }], parents: [{ id: 'p1' }] },
    });
  });

  it('adminCreateSchool trims inputs, applies defaults, and handles error/payload failure/success', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Err' } });
    expect(await adminCreateSchool({ name: '  Athena  ', adminNotes: '   ' })).toEqual({
      ok: false,
      error: 'Err',
    });
    expect(mockRpc).toHaveBeenCalledWith('admin_create_school', {
      p_name: 'Athena',
      p_country_code: 'GB',
      p_access_status: 'active',
      p_plan_tier: 'pilot',
      p_allowed_domains: [],
      p_allowed_emails: [],
      p_max_teachers: null,
      p_max_students: null,
      p_admin_notes: null,
    });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await adminCreateSchool({ name: 'Athena' })).toEqual({
      ok: false,
      error: 'Could not create school.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await adminCreateSchool({ name: 'Athena' })).toEqual({
      ok: false,
      error: 'Could not create school.',
    });

    mockRpc.mockResolvedValueOnce({
      data: { ok: true, schoolId: 's1', teacherJoinCode: 'ABC123' },
      error: null,
    });
    expect(
      await adminCreateSchool({
        name: '  Olympia  ',
        countryCode: 'GR',
        accessStatus: 'pilot',
        planTier: 'school',
        allowedDomains: ['olympia.gr'],
        allowedEmails: ['head@olympia.gr'],
        maxTeachers: 10,
        maxStudents: 200,
        adminNotes: '  VIP  ',
      }),
    ).toEqual({ ok: true, schoolId: 's1', teacherJoinCode: 'ABC123' });
    expect(mockRpc).toHaveBeenLastCalledWith('admin_create_school', {
      p_name: 'Olympia',
      p_country_code: 'GR',
      p_access_status: 'pilot',
      p_plan_tier: 'school',
      p_allowed_domains: ['olympia.gr'],
      p_allowed_emails: ['head@olympia.gr'],
      p_max_teachers: 10,
      p_max_students: 200,
      p_admin_notes: 'VIP',
    });
  });

  it('adminUpdateSchool handles defaults, clears, errors, and success', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Fail' } });
    expect(await adminUpdateSchool({ schoolId: 's1' })).toEqual({ ok: false, error: 'Fail' });
    expect(mockRpc).toHaveBeenCalledWith('admin_update_school', {
      p_school_id: 's1',
      p_name: null,
      p_country_code: null,
      p_access_status: null,
      p_plan_tier: null,
      p_allowed_domains: null,
      p_max_teachers: null,
      p_max_students: null,
      p_clear_max_teachers: false,
      p_clear_max_students: false,
      p_admin_notes: null,
    });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await adminUpdateSchool({ schoolId: 's1' })).toEqual({
      ok: false,
      error: 'Could not update school.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false, error: 'Bad tier' }, error: null });
    expect(await adminUpdateSchool({ schoolId: 's1' })).toEqual({ ok: false, error: 'Bad tier' });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await adminUpdateSchool({ schoolId: 's1' })).toEqual({
      ok: false,
      error: 'Could not update school.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
    expect(
      await adminUpdateSchool({
        schoolId: 's1',
        name: 'New Name',
        countryCode: 'CY',
        accessStatus: 'active',
        planTier: 'pilot',
        allowedDomains: ['cy.edu'],
        maxTeachers: 5,
        maxStudents: 50,
        clearMaxTeachers: true,
        clearMaxStudents: true,
        adminNotes: 'Updated',
      }),
    ).toEqual({ ok: true });
    expect(mockRpc).toHaveBeenLastCalledWith('admin_update_school', {
      p_school_id: 's1',
      p_name: 'New Name',
      p_country_code: 'CY',
      p_access_status: 'active',
      p_plan_tier: 'pilot',
      p_allowed_domains: ['cy.edu'],
      p_max_teachers: 5,
      p_max_students: 50,
      p_clear_max_teachers: true,
      p_clear_max_students: true,
      p_admin_notes: 'Updated',
    });
  });

  it('adminAddSchoolEmail trims/lowercases email and handles all outcomes', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Dup' } });
    expect(await adminAddSchoolEmail({ schoolId: 's1', email: '  TEACHER@School.ORG  ' })).toEqual({
      ok: false,
      error: 'Dup',
    });
    expect(mockRpc).toHaveBeenCalledWith('admin_add_school_email', {
      p_school_id: 's1',
      p_email: 'teacher@school.org',
      p_role: 'teacher',
    });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await adminAddSchoolEmail({ schoolId: 's1', email: 'a@b.c' })).toEqual({
      ok: false,
      error: 'Could not add teacher email.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await adminAddSchoolEmail({ schoolId: 's1', email: 'a@b.c' })).toEqual({
      ok: false,
      error: 'Could not add teacher email.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: true, linkedExistingUser: true }, error: null });
    expect(
      await adminAddSchoolEmail({ schoolId: 's1', email: 'admin@b.c', role: 'school_admin' }),
    ).toEqual({ ok: true, linkedExistingUser: true });
    expect(mockRpc).toHaveBeenLastCalledWith('admin_add_school_email', {
      p_school_id: 's1',
      p_email: 'admin@b.c',
      p_role: 'school_admin',
    });
  });

  it('adminRemoveSchoolEmail handles error, null, ok=false, and success', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Nope' } });
    expect(await adminRemoveSchoolEmail({ schoolId: 's1', emailId: 'e1' })).toEqual({
      ok: false,
      error: 'Nope',
    });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await adminRemoveSchoolEmail({ schoolId: 's1', emailId: 'e1' })).toEqual({
      ok: false,
      error: 'Could not remove email.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await adminRemoveSchoolEmail({ schoolId: 's1', emailId: 'e1' })).toEqual({
      ok: false,
      error: 'Could not remove email.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
    expect(await adminRemoveSchoolEmail({ schoolId: 's1', emailId: 'e1' })).toEqual({ ok: true });
  });

  it('adminReviewSchoolRequest trims notes, applies defaults, and handles all outcomes', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Fail' } });
    expect(await adminReviewSchoolRequest({ requestId: 'r1', decision: 'declined', adminNotes: '  ' })).toEqual({
      ok: false,
      error: 'Fail',
    });
    expect(mockRpc).toHaveBeenCalledWith('admin_review_school_request', {
      p_request_id: 'r1',
      p_decision: 'declined',
      p_access_status: 'active',
      p_plan_tier: 'pilot',
      p_allowed_domains: null,
      p_max_teachers: null,
      p_max_students: null,
      p_admin_notes: null,
    });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await adminReviewSchoolRequest({ requestId: 'r1', decision: 'approved' })).toEqual({
      ok: false,
      error: 'Could not review onboarding request.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await adminReviewSchoolRequest({ requestId: 'r1', decision: 'approved' })).toEqual({
      ok: false,
      error: 'Could not review request.',
    });

    mockRpc.mockResolvedValueOnce({
      data: { ok: true, status: 'approved', schoolId: 's2', teacherJoinCode: 'JOIN9' },
      error: null,
    });
    expect(
      await adminReviewSchoolRequest({
        requestId: 'r1',
        decision: 'approved',
        accessStatus: 'pilot',
        planTier: 'school',
        allowedDomains: ['d.edu'],
        maxTeachers: 8,
        maxStudents: 120,
        adminNotes: '  Welcome  ',
      }),
    ).toEqual({ ok: true, status: 'approved', schoolId: 's2', teacherJoinCode: 'JOIN9' });
    expect(mockRpc).toHaveBeenLastCalledWith('admin_review_school_request', {
      p_request_id: 'r1',
      p_decision: 'approved',
      p_access_status: 'pilot',
      p_plan_tier: 'school',
      p_allowed_domains: ['d.edu'],
      p_max_teachers: 8,
      p_max_students: 120,
      p_admin_notes: 'Welcome',
    });
  });

  it('fetchAdminErrors and adminUpdateErrorStatus handle error, null, ok=false, and success', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'DB fail' } });
    expect(await fetchAdminErrors()).toEqual({ ok: false, openCount: 0, errors: [], error: 'DB fail' });
    expect(mockRpc).toHaveBeenCalledWith('admin_list_errors', { p_status: 'all', p_limit: 100 });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await fetchAdminErrors('open', 20)).toEqual({
      ok: false,
      openCount: 0,
      errors: [],
      error: 'Could not load error logs.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await fetchAdminErrors()).toEqual({
      ok: false,
      openCount: 0,
      errors: [],
      error: 'Could not load error logs.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
    expect(await fetchAdminErrors()).toEqual({ ok: true, openCount: 0, errors: [] });

    mockRpc.mockResolvedValueOnce({
      data: { ok: true, openCount: 3, errors: [{ id: 'e1' }] },
      error: null,
    });
    expect(await fetchAdminErrors('resolved', 5)).toEqual({
      ok: true,
      openCount: 3,
      errors: [{ id: 'e1' }],
    });

    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Fail' } });
    expect(await adminUpdateErrorStatus('e1', 'acknowledged')).toEqual({ ok: false, error: 'Fail' });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await adminUpdateErrorStatus('e1', 'open')).toEqual({
      ok: false,
      error: 'Could not update error status.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
    expect(await adminUpdateErrorStatus('e1', 'open')).toEqual({
      ok: false,
      error: 'Could not update error status.',
    });

    mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
    expect(await adminUpdateErrorStatus('e1', 'resolved')).toEqual({ ok: true });
  });
});
