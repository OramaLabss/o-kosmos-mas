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

import {
  checkPlatformAdmin,
  resolveTeacherSchoolAccess,
  submitSchoolOnboardingRequest,
} from '../schoolAccessService';

describe('schoolAccessService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabaseState.current = { rpc: mockRpc };
  });

  describe('checkPlatformAdmin', () => {
    it('returns non-admin when supabase is null, errors, or returns no data', async () => {
      supabaseState.current = null;
      expect(await checkPlatformAdmin()).toEqual({ isAdmin: false, email: null });

      supabaseState.current = { rpc: mockRpc };
      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'err' } });
      expect(await checkPlatformAdmin()).toEqual({ isAdmin: false, email: null });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await checkPlatformAdmin()).toEqual({ isAdmin: false, email: null });
    });

    it('maps admin flag and email cleanly', async () => {
      mockRpc.mockResolvedValueOnce({
        data: { ok: true, isAdmin: true, email: 'admin@mythiko.app' },
        error: null,
      });
      expect(await checkPlatformAdmin()).toEqual({ isAdmin: true, email: 'admin@mythiko.app' });

      mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
      expect(await checkPlatformAdmin()).toEqual({ isAdmin: false, email: null });
    });
  });

  describe('resolveTeacherSchoolAccess', () => {
    it('handles null supabase, RPC error, and null data', async () => {
      supabaseState.current = null;
      expect(await resolveTeacherSchoolAccess()).toEqual({
        ok: false,
        matched: false,
        error: 'Supabase not configured.',
      });

      supabaseState.current = { rpc: mockRpc };
      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Auth failed' } });
      expect(await resolveTeacherSchoolAccess()).toEqual({
        ok: false,
        matched: false,
        error: 'Auth failed',
      });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await resolveTeacherSchoolAccess()).toEqual({
        ok: false,
        matched: false,
        error: 'Could not check school access.',
      });
    });

    it('handles ok=false payloads and success payloads with defaults', async () => {
      mockRpc.mockResolvedValueOnce({
        data: { ok: false, code: 'UNVERIFIED', error: 'Verify email' },
        error: null,
      });
      expect(await resolveTeacherSchoolAccess()).toEqual({
        ok: false,
        matched: false,
        code: 'UNVERIFIED',
        error: 'Verify email',
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: false }, error: null });
      expect(await resolveTeacherSchoolAccess()).toEqual({
        ok: false,
        matched: false,
        code: undefined,
        error: 'Could not resolve school access.',
      });

      const school = { id: 's1', name: 'Athena School' };
      const pendingRequest = { id: 'r1', schoolName: 'Athena School' };
      mockRpc.mockResolvedValueOnce({
        data: { ok: true, matched: true, autoLinked: true, school, pendingRequest },
        error: null,
      });
      expect(await resolveTeacherSchoolAccess()).toEqual({
        ok: true,
        matched: true,
        autoLinked: true,
        school,
        pendingRequest,
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
      expect(await resolveTeacherSchoolAccess()).toEqual({
        ok: true,
        matched: false,
        autoLinked: false,
        school: null,
        pendingRequest: null,
      });
    });
  });

  describe('submitSchoolOnboardingRequest', () => {
    it('handles null supabase, RPC error, null data, and ok=false/missing request', async () => {
      supabaseState.current = null;
      expect(await submitSchoolOnboardingRequest({ schoolName: 'Test' })).toEqual({
        ok: false,
        error: 'Supabase not configured.',
      });

      supabaseState.current = { rpc: mockRpc };
      mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Rate limit' } });
      expect(await submitSchoolOnboardingRequest({ schoolName: '  Test  ' })).toEqual({
        ok: false,
        error: 'Rate limit',
      });
      expect(mockRpc).toHaveBeenCalledWith('request_school_onboarding', {
        p_school_name: 'Test',
        p_country_code: 'GB',
        p_requested_domain: null,
        p_estimated_teachers: null,
        p_estimated_students: null,
        p_notes: null,
      });

      mockRpc.mockResolvedValueOnce({ data: null, error: null });
      expect(await submitSchoolOnboardingRequest({ schoolName: 'Test' })).toEqual({
        ok: false,
        error: 'Could not submit onboarding request.',
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: false, error: 'Duplicate' }, error: null });
      expect(await submitSchoolOnboardingRequest({ schoolName: 'Test' })).toEqual({
        ok: false,
        error: 'Duplicate',
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
      expect(await submitSchoolOnboardingRequest({ schoolName: 'Test' })).toEqual({
        ok: false,
        error: 'Could not submit onboarding request.',
      });
    });

    it('trims optional fields and returns created request', async () => {
      const request = { id: 'req-1', schoolName: 'Parthenon School' };
      mockRpc.mockResolvedValueOnce({ data: { ok: true, request }, error: null });

      const res = await submitSchoolOnboardingRequest({
        schoolName: '  Parthenon School  ',
        countryCode: 'US',
        requestedDomain: '  parthenon.edu  ',
        estimatedTeachers: 12,
        estimatedStudents: 150,
        notes: '  Fall launch  ',
      });
      expect(res).toEqual({ ok: true, request });
      expect(mockRpc).toHaveBeenCalledWith('request_school_onboarding', {
        p_school_name: 'Parthenon School',
        p_country_code: 'US',
        p_requested_domain: 'parthenon.edu',
        p_estimated_teachers: 12,
        p_estimated_students: 150,
        p_notes: 'Fall launch',
      });

      mockRpc.mockResolvedValueOnce({ data: { ok: true, request }, error: null });
      await submitSchoolOnboardingRequest({
        schoolName: 'X',
        requestedDomain: '   ',
        notes: '   ',
      });
      expect(mockRpc).toHaveBeenLastCalledWith('request_school_onboarding', {
        p_school_name: 'X',
        p_country_code: 'GB',
        p_requested_domain: null,
        p_estimated_teachers: null,
        p_estimated_students: null,
        p_notes: null,
      });
    });
  });
});
