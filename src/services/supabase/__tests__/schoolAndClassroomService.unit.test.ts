import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolSummary } from '../../../core/types';
import type { ReportAppErrorInput } from '../../errorReporter';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const SCHOOL_ID = '22222222-2222-4222-8222-222222222222';
const CLASS_ID = '33333333-3333-4333-8333-333333333333';

const TEST_SCHOOL: SchoolSummary = {
  id: SCHOOL_ID,
  name: 'Athens School',
  countryCode: 'GR',
  joinCode: 'ATH-123',
  memberRole: 'owner',
  logoUrl: 'https://cdn.example/logo.png',
};

const mocks = vi.hoisted(() => {
  const upload = vi.fn<
    (path: string, file: unknown, opts: unknown) => Promise<{ error: { message: string } | null }>
  >();
  const getPublicUrl = vi.fn<(path: string) => { data: { publicUrl: string } | null }>();
  const rpc = vi.fn<
    (fn: string, args?: unknown) => Promise<{ data: unknown; error: { message: string } | null }>
  >();

  const singleQueue: Array<{ data: unknown; error: { message: string } | null }> = [];
  const releaseInsertErrorRef: { current: { message: string } | null } = { current: null };
  const recordedInserts: Array<{ table: string; payload: unknown }> = [];

  const from = vi.fn<(table: string) => unknown>((table: string) => ({
    insert: (payload: unknown) => {
      recordedInserts.push({ table, payload });
      if (table === 'class_level_releases') {
        return Promise.resolve({ error: releaseInsertErrorRef.current });
      }
      return {
        select: () => ({
          single: () =>
            Promise.resolve(singleQueue.shift() ?? { data: null, error: null }),
        }),
      };
    },
  }));

  const client = {
    storage: {
      from: () => ({ upload, getPublicUrl }),
    },
    rpc,
    from,
  };

  return {
    upload,
    getPublicUrl,
    rpc,
    from,
    singleQueue,
    releaseInsertErrorRef,
    recordedInserts,
    client,
    supabaseRef: { current: client as typeof client | null },
    reportAppError: vi.fn<(input: ReportAppErrorInput) => void>(),
    isUuid: vi.fn<(val: string | null | undefined) => boolean>(
      (val) => typeof val === 'string' && /^[0-9a-f-]{36}$/i.test(val),
    ),
  };
});

vi.mock('../../../lib/supabase', () => ({
  get supabase() {
    return mocks.supabaseRef.current;
  },
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: [
    { id: 'lvl-t1', termNumber: 1 },
    { id: 'lvl-t2', termNumber: 2 },
  ],
}));

vi.mock('../../errorReporter', () => ({
  reportAppError: (input: ReportAppErrorInput) => mocks.reportAppError(input),
}));

vi.mock('../shared', () => ({
  isUuid: (val: string | null | undefined) => mocks.isUuid(val),
}));

import {
  createCloudParentInvite,
  createCloudSchool,
  createCloudTeacherClassroom,
  joinCloudSchoolByCode,
  previewCloudClassInvite,
  updateCloudSchoolBranding,
  uploadSchoolLogoFile,
} from '../schoolAndClassroomService';

const baseClassParams = {
  teacherUserId: USER_ID,
  schoolName: 'S',
  className: 'C',
  teacherDisplayName: 'T',
};

function fakeFile(type: string, size: number): File {
  return { type, size, name: 'logo' } as unknown as File;
}

describe('supabase/schoolAndClassroomService (isolated unit tests)', () => {
  beforeEach(() => {
    mocks.supabaseRef.current = mocks.client;
    mocks.upload.mockReset();
    mocks.getPublicUrl.mockReset();
    mocks.rpc.mockReset();
    mocks.from.mockClear();
    mocks.reportAppError.mockReset();
    mocks.singleQueue.length = 0;
    mocks.recordedInserts.length = 0;
    mocks.releaseInsertErrorRef.current = null;
  });

  describe('uploadSchoolLogoFile', () => {
    it('rejects unauthenticated users, empty/null files, invalid MIME types, and >2MB files', async () => {
      expect((await uploadSchoolLogoFile('bad-id', fakeFile('image/png', 100))).ok).toBe(false);
      expect((await uploadSchoolLogoFile(USER_ID, null as unknown as File)).error).toContain(
        'non-empty',
      );
      expect((await uploadSchoolLogoFile(USER_ID, fakeFile('image/png', 0))).error).toContain(
        'non-empty',
      );
      expect(
        (await uploadSchoolLogoFile(USER_ID, fakeFile('image/svg+xml', 100))).error,
      ).toContain('PNG, JPG, or WebP');
      expect(
        (await uploadSchoolLogoFile(USER_ID, fakeFile('image/png', 3 * 1024 * 1024))).error,
      ).toContain('2 MB');
    });

    it('uploads PNG/WebP/JPEG logos and handles storage errors, missing publicUrl, and thrown exceptions', async () => {
      mocks.upload.mockResolvedValueOnce({ error: { message: 'Bucket quota exceeded' } });
      expect(await uploadSchoolLogoFile(USER_ID, fakeFile('image/png', 1024))).toEqual({
        ok: false,
        error: 'Bucket quota exceeded',
      });

      mocks.upload.mockResolvedValueOnce({ error: null });
      mocks.getPublicUrl.mockReturnValueOnce({ data: { publicUrl: '' } });
      expect((await uploadSchoolLogoFile(USER_ID, fakeFile('image/webp', 1024))).ok).toBe(false);

      mocks.upload.mockResolvedValueOnce({ error: null });
      mocks.getPublicUrl.mockReturnValueOnce({
        data: { publicUrl: 'https://cdn.example/logo.jpg' },
      });
      expect(await uploadSchoolLogoFile(USER_ID, fakeFile('image/jpeg', 1024))).toEqual({
        ok: true,
        publicUrl: 'https://cdn.example/logo.jpg',
      });

      mocks.upload.mockRejectedValueOnce(new Error('Storage offline'));
      expect(await uploadSchoolLogoFile(USER_ID, fakeFile('image/png', 512))).toEqual({
        ok: false,
        error: 'Storage offline',
      });

      mocks.upload.mockRejectedValueOnce('raw');
      expect(await uploadSchoolLogoFile(USER_ID, fakeFile('image/png', 512))).toEqual({
        ok: false,
        error: 'Could not upload school logo.',
      });
    });
  });

  describe('createCloudSchool, updateCloudSchoolBranding, joinCloudSchoolByCode, previewCloudClassInvite', () => {
    it('creates and updates school branding with validation, RPC errors, and thrown rejections', async () => {
      mocks.supabaseRef.current = null;
      expect((await createCloudSchool({ schoolName: 'S' })).ok).toBe(false);
      expect((await updateCloudSchoolBranding({ schoolId: SCHOOL_ID })).ok).toBe(false);

      mocks.supabaseRef.current = mocks.client;
      expect(await createCloudSchool({ schoolName: '   ' })).toEqual({
        ok: false,
        error: 'Please enter a school name.',
      });

      mocks.rpc
        .mockResolvedValueOnce({ data: null, error: { message: 'RPC failed' } })
        .mockResolvedValueOnce({ data: { ok: false }, error: null })
        .mockResolvedValueOnce({ data: { ok: true, school: TEST_SCHOOL }, error: null });

      expect(await createCloudSchool({ schoolName: 'Athens', countryCode: '  ' })).toEqual({
        ok: false,
        error: 'RPC failed',
      });
      expect(await createCloudSchool({ schoolName: 'Athens' })).toEqual({
        ok: false,
        error: 'Could not create school.',
      });
      expect(
        await createCloudSchool({
          schoolName: ' Athens School ',
          countryCode: 'gr',
          logoUrl: ' https://cdn/l.png ',
        }),
      ).toEqual({ ok: true, school: TEST_SCHOOL });

      mocks.rpc.mockRejectedValueOnce(new Error('Create crash'));
      expect(await createCloudSchool({ schoolName: 'Athens' })).toEqual({
        ok: false,
        error: 'Create crash',
      });
      mocks.rpc.mockRejectedValueOnce('raw');
      expect(await createCloudSchool({ schoolName: 'Athens' })).toEqual({
        ok: false,
        error: 'Could not create school.',
      });

      // updateCloudSchoolBranding
      expect(await updateCloudSchoolBranding({ schoolId: 'bad' })).toEqual({
        ok: false,
        error: 'Active school required.',
      });
      mocks.rpc
        .mockResolvedValueOnce({ data: null, error: { message: 'Denied' } })
        .mockResolvedValueOnce({ data: null, error: null })
        .mockResolvedValueOnce({ data: { ok: true, school: TEST_SCHOOL }, error: null });
      expect(await updateCloudSchoolBranding({ schoolId: SCHOOL_ID })).toEqual({
        ok: false,
        error: 'Denied',
      });
      expect(await updateCloudSchoolBranding({ schoolId: SCHOOL_ID })).toEqual({
        ok: false,
        error: 'Could not update school branding.',
      });
      expect(
        await updateCloudSchoolBranding({
          schoolId: SCHOOL_ID,
          schoolName: 'New Name',
          clearLogo: true,
        }),
      ).toEqual({ ok: true, school: TEST_SCHOOL });

      mocks.rpc.mockRejectedValueOnce(new Error('Branding crash'));
      expect(await updateCloudSchoolBranding({ schoolId: SCHOOL_ID })).toEqual({
        ok: false,
        error: 'Branding crash',
      });
      mocks.rpc.mockRejectedValueOnce('raw');
      expect(await updateCloudSchoolBranding({ schoolId: SCHOOL_ID })).toEqual({
        ok: false,
        error: 'Could not update school branding.',
      });
    });

    it('handles joinCloudSchoolByCode and previewCloudClassInvite across happy and error paths', async () => {
      mocks.supabaseRef.current = null;
      expect((await joinCloudSchoolByCode('ATH-123')).ok).toBe(false);
      expect((await previewCloudClassInvite('MYT-1234')).ok).toBe(false);

      mocks.supabaseRef.current = mocks.client;
      expect(await joinCloudSchoolByCode('  ')).toEqual({
        ok: false,
        error: 'Please enter a school join code.',
      });

      mocks.rpc
        .mockResolvedValueOnce({ data: null, error: { message: 'Invalid join' } })
        .mockResolvedValueOnce({ data: { ok: false }, error: null })
        .mockResolvedValueOnce({ data: { ok: true, school: TEST_SCHOOL }, error: null });
      expect(await joinCloudSchoolByCode('ath-1')).toEqual({ ok: false, error: 'Invalid join' });
      expect(await joinCloudSchoolByCode('ath-1')).toEqual({
        ok: false,
        error: 'School join code not found.',
      });
      expect(await joinCloudSchoolByCode(' ath-123 ')).toEqual({ ok: true, school: TEST_SCHOOL });

      mocks.rpc.mockRejectedValueOnce(new Error('Join offline'));
      expect(await joinCloudSchoolByCode('ath-123')).toEqual({ ok: false, error: 'Join offline' });
      mocks.rpc.mockRejectedValueOnce('raw');
      expect(await joinCloudSchoolByCode('ath-123')).toEqual({
        ok: false,
        error: 'School join code not found.',
      });

      // previewCloudClassInvite
      expect((await previewCloudClassInvite('ab')).ok).toBe(false);
      mocks.rpc
        .mockResolvedValueOnce({ data: null, error: { message: 'Preview err' } })
        .mockResolvedValueOnce({ data: null, error: null })
        .mockResolvedValueOnce({
          data: { ok: true, schoolName: 'Athens', className: 'Y1' },
          error: null,
        });
      expect(await previewCloudClassInvite('myt-1')).toEqual({ ok: false, error: 'Preview err' });
      expect(await previewCloudClassInvite('myt-1')).toEqual({
        ok: false,
        error: 'Invite code not found.',
      });
      expect((await previewCloudClassInvite(' myt-1234 ')).ok).toBe(true);

      mocks.rpc.mockRejectedValueOnce(new Error('Offline'));
      expect(await previewCloudClassInvite('myt-1234')).toEqual({
        ok: false,
        error: 'Cloud service unavailable.',
      });
    });
  });

  describe('createCloudParentInvite & createCloudTeacherClassroom', () => {
    it('creates parent invites and validates UUIDs, DB errors, and thrown exceptions', async () => {
      expect(
        await createCloudParentInvite({ classroomId: 'bad', createdByUserId: USER_ID }),
      ).toEqual({ ok: false, error: 'Active cloud classroom required.' });

      mocks.singleQueue.push(
        { data: null, error: { message: 'Insert failed' } },
        { data: null, error: null },
        {
          data: {
            id: 'inv-1',
            classroom_id: CLASS_ID,
            school_id: null,
            invite_code: 'INV-TEST1',
            invited_email: null,
            child_hint_name: null,
            expires_at: '2026-07-01T00:00:00Z',
            redeemed_at: '2026-06-05T00:00:00Z',
            redeemed_child_id: 'kid-1',
          },
          error: null,
        },
        {
          data: {
            id: 'inv-2',
            classroom_id: CLASS_ID,
            school_id: SCHOOL_ID,
            invite_code: 'INV-TEST2',
            invited_email: 'p@example.com',
            child_hint_name: 'Ariadne',
            expires_at: '2026-07-01T00:00:00Z',
            redeemed_at: null,
            redeemed_child_id: null,
          },
          error: null,
        },
      );

      expect(
        await createCloudParentInvite({ classroomId: CLASS_ID, createdByUserId: USER_ID }),
      ).toEqual({ ok: false, error: 'Insert failed' });
      expect(
        await createCloudParentInvite({ classroomId: CLASS_ID, createdByUserId: USER_ID }),
      ).toEqual({ ok: false, error: 'Could not create parent invite.' });

      const created = await createCloudParentInvite({
        classroomId: CLASS_ID,
        schoolId: 'not-uuid',
        createdByUserId: USER_ID,
      });
      expect(created.ok).toBe(true);
      expect(created.invite?.schoolId).toBeNull();
      expect(created.invite?.invitedEmail).toBeNull();

      const fullCreated = await createCloudParentInvite({
        classroomId: CLASS_ID,
        schoolId: SCHOOL_ID,
        createdByUserId: USER_ID,
        invitedEmail: ' p@example.com ',
        childHintName: ' Ariadne ',
      });
      expect(fullCreated.invite?.redeemedAt).toBeNull();

      mocks.from.mockImplementationOnce(() => {
        throw new Error('Invite crash');
      });
      expect(
        await createCloudParentInvite({ classroomId: CLASS_ID, createdByUserId: USER_ID }),
      ).toEqual({ ok: false, error: 'Invite crash' });

      mocks.from.mockImplementationOnce(() => {
        throw 'raw';
      });
      expect(
        await createCloudParentInvite({ classroomId: CLASS_ID, createdByUserId: USER_ID }),
      ).toEqual({ ok: false, error: 'Could not create parent invite.' });
    });

    it('creates teacher classrooms, seeds term 1 unlocked / term >1 locked releases, and handles errors', async () => {
      mocks.supabaseRef.current = null;
      expect(await createCloudTeacherClassroom(baseClassParams)).toEqual({
        ok: false,
        error: 'Supabase not configured',
      });

      mocks.supabaseRef.current = mocks.client;
      expect(
        await createCloudTeacherClassroom({ ...baseClassParams, teacherUserId: 'not-uuid' }),
      ).toEqual({ ok: false, error: 'Valid teacher account required.' });

      mocks.singleQueue.push(
        { data: null, error: { message: 'Duplicate code' } },
        { data: null, error: null },
        {
          data: {
            id: CLASS_ID,
            school_id: SCHOOL_ID,
            school_name: 'Athens Primary',
            class_name: 'Year 2',
            teacher_display_name: 'Kyria Sofia',
            class_code: 'MYT-ABCD',
            active_term: 2,
          },
          error: null,
        },
        {
          data: {
            id: CLASS_ID,
            school_id: null,
            school_name: 'My Greek School',
            class_name: 'Year 1',
            teacher_display_name: 'Teacher',
            class_code: 'MYT-EFGH',
            active_term: null,
          },
          error: null,
        },
      );

      expect(await createCloudTeacherClassroom(baseClassParams)).toEqual({
        ok: false,
        error: 'Duplicate code',
      });
      expect(await createCloudTeacherClassroom(baseClassParams)).toEqual({
        ok: false,
        error: 'Failed to create classroom',
      });

      const cleanRes = await createCloudTeacherClassroom({
        teacherUserId: USER_ID,
        schoolId: SCHOOL_ID,
        schoolName: 'Athens Primary',
        schoolLogoUrl: 'https://cdn/l.png',
        className: 'Year 2',
        teacherDisplayName: 'Kyria Sofia',
      });
      expect(cleanRes.ok).toBe(true);
      expect(cleanRes.classroom?.schoolId).toBe(SCHOOL_ID);
      expect(cleanRes.classroom?.activeTerm).toBe(2);

      mocks.releaseInsertErrorRef.current = { message: 'Release seed warning' };
      const okRes = await createCloudTeacherClassroom({
        teacherUserId: USER_ID,
        schoolId: 'invalid-school-id',
        schoolName: undefined as unknown as string,
        className: undefined as unknown as string,
        teacherDisplayName: undefined as unknown as string,
        classCode: ' myt-abcd ',
      });
      expect(okRes.ok).toBe(true);
      expect(okRes.classroom?.releases['lvl-t1']?.status).toBe('unlocked');
      expect(okRes.classroom?.releases['lvl-t2']?.status).toBe('locked');
      expect(mocks.reportAppError).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'seed_class_level_releases' }),
      );

      mocks.from
        .mockImplementationOnce(() => {
          throw new Error('Classroom crash');
        })
        .mockImplementationOnce(() => {
          throw 'raw';
        });
      expect(await createCloudTeacherClassroom(baseClassParams)).toEqual({
        ok: false,
        error: 'Classroom crash',
      });
      expect(await createCloudTeacherClassroom(baseClassParams)).toEqual({
        ok: false,
        error: 'Failed to create classroom',
      });
    });
  });
});
