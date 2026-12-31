// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockResetPasswordForEmail = vi.fn<
  (email: string, options?: { redirectTo?: string }) => Promise<{ error: { message: string } | null }>
>();
const mockUpdateUser = vi.fn<
  (attrs: { password: string }) => Promise<{ error: { message: string } | null }>
>();
const mockRpc = vi.fn<
  (fn: string, params?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>
>();
const mockFrom = vi.fn<(table: string) => unknown>();

const supabaseState = vi.hoisted(() => ({
  current: null as Record<string, unknown> | null,
}));

vi.mock('../../lib/supabase', () => ({
  get supabase() {
    return supabaseState.current;
  },
}));

vi.mock('../platformSupabase', () => ({
  isUuid: vi.fn<(val: unknown) => boolean>(
    (val) =>
      typeof val === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val),
  ),
}));

import {
  checkParentPin,
  createCloudWeeklyQuest,
  deleteCloudWeeklyQuest,
  fetchActiveWeeklyQuests,
  fetchParentPinStatus,
  fetchSchoolStaff,
  requestPasswordReset,
  saveParentPin,
  updateAccountPassword,
  updateSchoolMemberStatus,
} from '../accountServices';

const VALID_CLASS_ID = '11111111-1111-4111-8111-111111111111';
const VALID_USER_ID = '22222222-2222-4222-8222-222222222222';
const VALID_QUEST_ID = '33333333-3333-4333-8333-333333333333';
const VALID_SCHOOL_ID = '44444444-4444-4444-8444-444444444444';

function makeQuestRow(overrides: Record<string, unknown> = {}) {
  return {
    id: VALID_QUEST_ID,
    classroom_id: VALID_CLASS_ID,
    quest_type: 'story',
    target_id: 'story-1',
    title_el: 'Ιστορία',
    title_en: 'Story',
    teacher_note: 'Practice aloud',
    starts_on: '2026-12-01',
    ends_on: '2026-12-31',
    created_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

describe('accountServices', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabaseState.current = {
      auth: {
        resetPasswordForEmail: mockResetPasswordForEmail,
        updateUser: mockUpdateUser,
      },
      rpc: mockRpc,
      from: mockFrom,
    };
  });

  describe('password reset & update', () => {
    it('fails cleanly when supabase is unavailable or email is blank', async () => {
      supabaseState.current = null;
      expect(await requestPasswordReset('parent@example.com')).toEqual({
        ok: false,
        error: 'Cloud service unavailable.',
      });

      supabaseState.current = {
        auth: { resetPasswordForEmail: mockResetPasswordForEmail, updateUser: mockUpdateUser },
      };
      expect(await requestPasswordReset('   ')).toEqual({
        ok: false,
        error: 'Please enter your email address.',
      });
      expect(mockResetPasswordForEmail).not.toHaveBeenCalled();
    });

    it('sends trimmed email with origin redirectTo and handles errors', async () => {
      mockResetPasswordForEmail.mockResolvedValueOnce({ error: null });
      const okRes = await requestPasswordReset('  parent@example.com  ');
      expect(okRes).toEqual({ ok: true });
      expect(mockResetPasswordForEmail).toHaveBeenCalledWith('parent@example.com', {
        redirectTo: `${window.location.origin}/auth/reset`,
      });

      mockResetPasswordForEmail.mockResolvedValueOnce({ error: { message: 'Rate limited' } });
      expect(await requestPasswordReset('parent@example.com')).toEqual({
        ok: false,
        error: 'Rate limited',
      });
    });

    it('omits redirectTo when window is undefined', async () => {
      const origWindow = globalThis.window;
      vi.stubGlobal('window', undefined);
      mockResetPasswordForEmail.mockResolvedValueOnce({ error: null });
      try {
        expect(await requestPasswordReset('parent@example.com')).toEqual({ ok: true });
        expect(mockResetPasswordForEmail).toHaveBeenCalledWith('parent@example.com', {
          redirectTo: undefined,
        });
      } finally {
        vi.stubGlobal('window', origWindow);
      }
    });

    it('validates password length and handles supabase unavailable/error/success', async () => {
      supabaseState.current = null;
      expect(await updateAccountPassword('strongpass123')).toEqual({
        ok: false,
        error: 'Cloud service unavailable.',
      });

      supabaseState.current = { auth: { updateUser: mockUpdateUser } };
      expect(await updateAccountPassword('short')).toEqual({
        ok: false,
        error: 'Password must be at least 8 characters.',
      });
      expect(mockUpdateUser).not.toHaveBeenCalled();

      mockUpdateUser.mockResolvedValueOnce({ error: { message: 'Weak password' } });
      expect(await updateAccountPassword('12345678')).toEqual({ ok: false, error: 'Weak password' });

      mockUpdateUser.mockResolvedValueOnce({ error: null });
      expect(await updateAccountPassword('12345678')).toEqual({ ok: true });
    });
  });

  describe('parent PIN RPCs', () => {
    it('returns unavailable when supabase is null', async () => {
      supabaseState.current = null;
      expect(await fetchParentPinStatus()).toEqual({ ok: false, error: 'Cloud service unavailable.' });
      expect(await saveParentPin('1234')).toEqual({ ok: false, error: 'Cloud service unavailable.' });
      expect(await checkParentPin('1234')).toEqual({ ok: false, error: 'Cloud service unavailable.' });
    });

    it('fetches parent PIN status with success, null data, and error paths', async () => {
      mockRpc.mockResolvedValueOnce({ data: { ok: true, pinSet: true }, error: null });
      expect(await fetchParentPinStatus()).toEqual({ ok: true, pinSet: true });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await fetchParentPinStatus()).toEqual({ ok: false });

      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'RPC failed' } });
      expect(await fetchParentPinStatus()).toEqual({ ok: false, error: 'RPC failed' });
    });

    it('validates 4-digit PIN and saves with optional currentPin', async () => {
      expect(await saveParentPin('12a4')).toEqual({ ok: false, error: 'PIN must be exactly 4 digits.' });
      expect(await saveParentPin('123')).toEqual({ ok: false, error: 'PIN must be exactly 4 digits.' });
      expect(mockRpc).not.toHaveBeenCalled();

      mockRpc.mockResolvedValueOnce({ data: { ok: true, pinSet: true }, error: null });
      expect(await saveParentPin('1234')).toEqual({ ok: true, pinSet: true });
      expect(mockRpc).toHaveBeenCalledWith('set_parent_pin', { p_new_pin: '1234', p_current_pin: null });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await saveParentPin('5678', '1234')).toEqual({ ok: false });
      expect(mockRpc).toHaveBeenLastCalledWith('set_parent_pin', { p_new_pin: '5678', p_current_pin: '1234' });

      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Wrong PIN' } });
      expect(await saveParentPin('5678', '9999')).toEqual({ ok: false, error: 'Wrong PIN' });
    });

    it('checks parent PIN with success, null data, and error paths', async () => {
      mockRpc.mockResolvedValueOnce({ data: { ok: true, attemptsRemaining: 3 }, error: null });
      expect(await checkParentPin('1234')).toEqual({ ok: true, attemptsRemaining: 3 });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await checkParentPin('1234')).toEqual({ ok: false });

      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Locked' } });
      expect(await checkParentPin('0000')).toEqual({ ok: false, error: 'Locked' });
    });
  });

  describe('weekly class quests', () => {
    it('fetchActiveWeeklyQuests handles unavailable/invalid UUID, error, null, and maps rows', async () => {
      supabaseState.current = null;
      expect(await fetchActiveWeeklyQuests(VALID_CLASS_ID)).toEqual([]);

      supabaseState.current = { from: mockFrom };
      expect(await fetchActiveWeeklyQuests('not-a-uuid')).toEqual([]);
      expect(mockFrom).not.toHaveBeenCalled();

      const limitMock = vi.fn<() => Promise<{ data: unknown; error: { message: string } | null }>>();
      const orderMock = vi.fn<() => { limit: typeof limitMock }>(() => ({ limit: limitMock }));
      const gteMock = vi.fn<() => { order: typeof orderMock }>(() => ({ order: orderMock }));
      const eqMock = vi.fn<() => { gte: typeof gteMock }>(() => ({ gte: gteMock }));
      const selectMock = vi.fn<() => { eq: typeof eqMock }>(() => ({ eq: eqMock }));
      mockFrom.mockReturnValue({ select: selectMock });

      limitMock.mockResolvedValueOnce({ data: null, error: { message: 'fail' } });
      expect(await fetchActiveWeeklyQuests(VALID_CLASS_ID)).toEqual([]);

      limitMock.mockResolvedValueOnce({ data: null, error: null });
      expect(await fetchActiveWeeklyQuests(VALID_CLASS_ID)).toEqual([]);

      limitMock.mockResolvedValueOnce({
        data: [makeQuestRow(), makeQuestRow({ id: 'q2', teacher_note: undefined })],
        error: null,
      });
      const quests = await fetchActiveWeeklyQuests(VALID_CLASS_ID);
      expect(quests).toHaveLength(2);
      expect(quests[0]).toMatchObject({
        id: VALID_QUEST_ID,
        classroomId: VALID_CLASS_ID,
        questType: 'story',
        targetId: 'story-1',
        titleEl: 'Ιστορία',
        titleEn: 'Story',
        teacherNote: 'Practice aloud',
      });
      expect(quests[1]?.teacherNote).toBeNull();
    });

    it('createCloudWeeklyQuest validates inputs, sends optional dates, and handles error/success', async () => {
      const baseInput = {
        classroomId: VALID_CLASS_ID,
        createdByUserId: VALID_USER_ID,
        questType: 'story' as const,
        targetId: 'story-1',
        titleEl: '  Τίτλος  ',
        titleEn: '  Title  ',
      };

      supabaseState.current = null;
      expect(await createCloudWeeklyQuest(baseInput)).toEqual({
        ok: false,
        error: 'Active cloud classroom required.',
      });

      supabaseState.current = { from: mockFrom };
      expect(await createCloudWeeklyQuest({ ...baseInput, classroomId: 'bad' })).toEqual({
        ok: false,
        error: 'Active cloud classroom required.',
      });
      expect(await createCloudWeeklyQuest({ ...baseInput, createdByUserId: 'bad' })).toEqual({
        ok: false,
        error: 'Active cloud classroom required.',
      });

      const singleMock = vi.fn<() => Promise<{ data: unknown; error: { message: string } | null }>>();
      const selectMock = vi.fn<() => { single: typeof singleMock }>(() => ({ single: singleMock }));
      const insertMock = vi.fn<(payload: Record<string, unknown>) => { select: typeof selectMock }>(
        () => ({ select: selectMock }),
      );
      mockFrom.mockReturnValue({ insert: insertMock });

      singleMock.mockResolvedValueOnce({ data: makeQuestRow(), error: null });
      const res = await createCloudWeeklyQuest({
        ...baseInput,
        teacherNote: '  Read twice  ',
        startsOn: '2026-12-01',
        endsOn: '2026-12-07',
      });
      expect(res.ok).toBe(true);
      expect(res.quest?.id).toBe(VALID_QUEST_ID);
      expect(insertMock).toHaveBeenCalledWith({
        classroom_id: VALID_CLASS_ID,
        created_by_user_id: VALID_USER_ID,
        quest_type: 'story',
        target_id: 'story-1',
        title_el: 'Τίτλος',
        title_en: 'Title',
        teacher_note: 'Read twice',
        starts_on: '2026-12-01',
        ends_on: '2026-12-07',
      });

      singleMock.mockResolvedValueOnce({ data: null, error: null });
      expect(await createCloudWeeklyQuest({ ...baseInput, teacherNote: '   ' })).toEqual({
        ok: false,
        error: 'Could not create weekly quest.',
      });
      expect(insertMock).toHaveBeenLastCalledWith({
        classroom_id: VALID_CLASS_ID,
        created_by_user_id: VALID_USER_ID,
        quest_type: 'story',
        target_id: 'story-1',
        title_el: 'Τίτλος',
        title_en: 'Title',
        teacher_note: null,
      });

      singleMock.mockResolvedValueOnce({ data: null, error: { message: 'Insert failed' } });
      expect(await createCloudWeeklyQuest(baseInput)).toEqual({ ok: false, error: 'Insert failed' });
    });

    it('deleteCloudWeeklyQuest validates UUID and returns boolean status', async () => {
      supabaseState.current = null;
      expect(await deleteCloudWeeklyQuest(VALID_QUEST_ID)).toBe(false);

      supabaseState.current = { from: mockFrom };
      expect(await deleteCloudWeeklyQuest('invalid')).toBe(false);

      const eqMock = vi.fn<() => Promise<{ error: { message: string } | null }>>();
      mockFrom.mockReturnValue({ delete: () => ({ eq: eqMock }) });

      eqMock.mockResolvedValueOnce({ error: { message: 'Denied' } });
      expect(await deleteCloudWeeklyQuest(VALID_QUEST_ID)).toBe(false);

      eqMock.mockResolvedValueOnce({ error: null });
      expect(await deleteCloudWeeklyQuest(VALID_QUEST_ID)).toBe(true);
    });
  });

  describe('school staff RPCs', () => {
    it('fetchSchoolStaff handles guards, errors, empty payload, and success', async () => {
      supabaseState.current = null;
      expect(await fetchSchoolStaff(VALID_SCHOOL_ID)).toEqual({
        ok: false,
        staff: [],
        error: 'Active school required.',
      });

      supabaseState.current = { rpc: mockRpc };
      expect(await fetchSchoolStaff('bad-id')).toEqual({
        ok: false,
        staff: [],
        error: 'Active school required.',
      });

      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'RPC error' } });
      expect(await fetchSchoolStaff(VALID_SCHOOL_ID)).toEqual({
        ok: false,
        staff: [],
        error: 'RPC error',
      });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await fetchSchoolStaff(VALID_SCHOOL_ID)).toEqual({
        ok: false,
        staff: [],
        error: 'Could not load staff.',
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: false, error: 'Forbidden' }, error: null });
      expect(await fetchSchoolStaff(VALID_SCHOOL_ID)).toEqual({
        ok: false,
        staff: [],
        error: 'Forbidden',
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
      expect(await fetchSchoolStaff(VALID_SCHOOL_ID)).toEqual({ ok: true, staff: [] });

      const member = { userId: VALID_USER_ID, email: 't@school.org', role: 'teacher', status: 'active' };
      mockRpc.mockResolvedValueOnce({ data: { ok: true, staff: [member] }, error: null });
      expect(await fetchSchoolStaff(VALID_SCHOOL_ID)).toEqual({ ok: true, staff: [member] });
    });

    it('updateSchoolMemberStatus validates UUIDs and returns RPC result', async () => {
      supabaseState.current = null;
      expect(await updateSchoolMemberStatus(VALID_SCHOOL_ID, VALID_USER_ID, 'revoked')).toEqual({
        ok: false,
        error: 'Invalid staff member.',
      });

      supabaseState.current = { rpc: mockRpc };
      expect(await updateSchoolMemberStatus('bad', VALID_USER_ID, 'revoked')).toEqual({
        ok: false,
        error: 'Invalid staff member.',
      });
      expect(await updateSchoolMemberStatus(VALID_SCHOOL_ID, 'bad', 'active')).toEqual({
        ok: false,
        error: 'Invalid staff member.',
      });

      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'DB error' } });
      expect(await updateSchoolMemberStatus(VALID_SCHOOL_ID, VALID_USER_ID, 'revoked')).toEqual({
        ok: false,
        error: 'DB error',
      });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await updateSchoolMemberStatus(VALID_SCHOOL_ID, VALID_USER_ID, 'revoked')).toEqual({
        ok: false,
        error: undefined,
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
      expect(await updateSchoolMemberStatus(VALID_SCHOOL_ID, VALID_USER_ID, 'active')).toEqual({
        ok: true,
        error: undefined,
      });
      expect(mockRpc).toHaveBeenLastCalledWith('set_school_member_status', {
        p_school_id: VALID_SCHOOL_ID,
        p_user_id: VALID_USER_ID,
        p_status: 'active',
      });
    });
  });
});
