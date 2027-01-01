import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountRole } from '../../../core/types';
import type { ReportAppErrorInput } from '../../errorReporter';

const mocks = vi.hoisted(() => {
  const api = {
    getSession: vi.fn<() => Promise<{ data: { session: unknown } | null }>>(),
    signInWithPassword: vi.fn<
      (creds: { email: string; password: string }) => Promise<{
        data: { user: { id: string; email?: string } | null } | null;
        error: { message: string } | null;
      }>
    >(),
    signUp: vi.fn<
      (args: unknown) => Promise<{
        data: {
          user: { id: string; email?: string; identities?: unknown[] } | null;
          session: unknown;
        } | null;
        error: { message: string } | null;
      }>
    >(),
    resend: vi.fn<(args: unknown) => Promise<{ error: { message: string } | null }>>(),
    signOut: vi.fn<() => Promise<void>>(),
    from: vi.fn<(table: string) => unknown>(),
  };
  const client = {
    auth: {
      getSession: () => api.getSession(),
      signInWithPassword: (c: { email: string; password: string }) => api.signInWithPassword(c),
      signUp: (a: unknown) => api.signUp(a),
      resend: (a: unknown) => api.resend(a),
      signOut: () => api.signOut(),
    },
    from: (t: string) => api.from(t),
  };
  return {
    api,
    client,
    supabaseRef: { current: client as typeof client | null },
    reportAppError: vi.fn<(input: ReportAppErrorInput) => void>(),
  };
});

vi.mock('../../../lib/supabase', () => ({
  get supabase() {
    return mocks.supabaseRef.current;
  },
}));

vi.mock('../../errorReporter', () => ({
  reportAppError: (input: ReportAppErrorInput) => mocks.reportAppError(input),
}));

import {
  ensureAdultBootstrap,
  getCurrentAuthSession,
  resendVerificationEmail,
  signInWithEmail,
  signOutAccount,
  signUpAdultAccount,
} from '../authService';

const makeSignUp = (
  overrides: Partial<{
    email: string;
    password: string;
    displayName: string;
    role: AccountRole;
    gdprConsentAccepted: boolean;
    pendingInviteCode: string | null;
  }> = {},
) => ({
  email: 'adult@example.com',
  password: 'secret-password',
  displayName: 'Eleni',
  role: 'parent' as AccountRole,
  gdprConsentAccepted: true,
  ...overrides,
});

describe('supabase/authService (isolated unit tests)', () => {
  beforeEach(() => {
    mocks.supabaseRef.current = mocks.client;
    mocks.api.getSession.mockReset();
    mocks.api.signInWithPassword.mockReset();
    mocks.api.signUp.mockReset();
    mocks.api.resend.mockReset();
    mocks.api.signOut.mockReset();
    mocks.api.from.mockReset();
    mocks.reportAppError.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('getCurrentAuthSession', () => {
    it('returns null when supabase is unconfigured, session is absent, or getSession throws', async () => {
      mocks.supabaseRef.current = null;
      expect(await getCurrentAuthSession()).toBeNull();

      mocks.supabaseRef.current = mocks.client;
      mocks.api.getSession.mockResolvedValueOnce({ data: { session: null } });
      expect(await getCurrentAuthSession()).toBeNull();

      mocks.api.getSession.mockRejectedValueOnce(new Error('Storage blocked'));
      expect(await getCurrentAuthSession()).toBeNull();
      expect(mocks.reportAppError).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'get_current_auth_session', severity: 'warning' }),
      );
    });

    it('returns normalized AuthSessionSummary including missing email fallback', async () => {
      mocks.api.getSession
        .mockResolvedValueOnce({
          data: { session: { user: { id: 'u-1', email: 'parent@example.com' } } },
        })
        .mockResolvedValueOnce({ data: { session: { user: { id: 'u-2' } } } });

      expect(await getCurrentAuthSession()).toEqual({
        userId: 'u-1',
        email: 'parent@example.com',
      });
      expect(await getCurrentAuthSession()).toEqual({ userId: 'u-2', email: '' });
    });
  });

  describe('signInWithEmail', () => {
    it('handles unconfigured supabase, blank/non-string emails, auth errors, success, and throws', async () => {
      mocks.supabaseRef.current = null;
      expect(await signInWithEmail('a@b.com', 'pw')).toEqual({
        ok: false,
        error: 'Supabase not configured.',
      });

      mocks.supabaseRef.current = mocks.client;
      expect((await signInWithEmail('   ', 'pw')).ok).toBe(false);
      expect((await signInWithEmail(null as unknown as string, 'pw')).ok).toBe(false);

      mocks.api.signInWithPassword
        .mockResolvedValueOnce({
          data: { user: null },
          error: { message: 'Invalid login credentials' },
        })
        .mockResolvedValueOnce({ data: { user: null }, error: null })
        .mockResolvedValueOnce({ data: { user: { id: 'u-9' } }, error: null })
        .mockRejectedValueOnce(new Error('Failed to fetch'))
        .mockRejectedValueOnce('string-failure');

      expect(await signInWithEmail('  Parent@Example.com ', 'secret')).toEqual({
        ok: false,
        error: 'Invalid login credentials',
      });
      expect(mocks.api.signInWithPassword).toHaveBeenCalledWith({
        email: 'Parent@Example.com',
        password: 'secret',
      });
      expect(await signInWithEmail('p@example.com', 'secret')).toEqual({
        ok: false,
        error: 'Sign-in failed.',
      });
      expect(await signInWithEmail('  fallback@example.com ', 'secret')).toEqual({
        ok: true,
        user: { userId: 'u-9', email: 'fallback@example.com' },
      });
      expect(await signInWithEmail('p@example.com', 'pw')).toEqual({
        ok: false,
        error: 'Failed to fetch',
      });
      expect(await signInWithEmail('p@example.com', 'pw')).toEqual({
        ok: false,
        error: 'Sign-in failed.',
      });
    });
  });

  describe('signUpAdultAccount', () => {
    it('validates supabase config, GDPR consent, blank email, anti-enumeration, and confirmation flow', async () => {
      mocks.supabaseRef.current = null;
      expect((await signUpAdultAccount(makeSignUp())).error).toBe('Supabase not configured.');

      mocks.supabaseRef.current = mocks.client;
      expect((await signUpAdultAccount(makeSignUp({ gdprConsentAccepted: false }))).error).toContain(
        'GDPR',
      );
      expect((await signUpAdultAccount(makeSignUp({ email: '  ' }))).error).toContain('email');
      expect(
        (await signUpAdultAccount(makeSignUp({ email: null as unknown as string }))).ok,
      ).toBe(false);

      vi.stubGlobal('window', { location: { origin: 'https://mythiko.eu' } });
      mocks.api.signUp
        .mockResolvedValueOnce({
          data: { user: null, session: null },
          error: { message: 'Weak password' },
        })
        .mockResolvedValueOnce({ data: { user: null, session: null }, error: null })
        .mockResolvedValueOnce({
          data: { user: { id: 'u-dup', identities: [] }, session: null },
          error: null,
        })
        .mockResolvedValueOnce({
          data: { user: { id: 'u-pend', identities: [{ id: '1' }] }, session: null },
          error: null,
        });

      expect(
        await signUpAdultAccount(
          makeSignUp({ role: 'teacher', displayName: '', pendingInviteCode: ' inv-abc ' }),
        ),
      ).toEqual({ ok: false, error: 'Weak password' });
      expect(mocks.api.signUp).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            emailRedirectTo: 'https://mythiko.eu/auth/callback',
            data: expect.objectContaining({
              display_name: 'Teacher',
              pending_invite_code: 'INV-ABC',
            }),
          }),
        }),
      );
      expect(await signUpAdultAccount(makeSignUp())).toEqual({
        ok: false,
        error: 'Could not create account.',
      });
      expect((await signUpAdultAccount(makeSignUp())).error).toContain('already exists');
      expect(
        await signUpAdultAccount(
          makeSignUp({ email: ' new@example.com ', displayName: null as unknown as string }),
        ),
      ).toEqual({
        ok: true,
        needsConfirmation: true,
        user: { userId: 'u-pend', email: 'new@example.com' },
      });
    });

    it('bootstraps when signUp returns an active session and handles bootstrap or thrown errors', async () => {
      vi.stubGlobal('window', { location: { origin: '' } });
      const upsert = vi
        .fn<() => Promise<{ error: { message: string } | null }>>()
        .mockResolvedValueOnce({ error: { message: 'Membership failed' } })
        .mockResolvedValueOnce({ error: null });
      mocks.api.from.mockReturnValue({ upsert });

      mocks.api.signUp.mockResolvedValue({
        data: {
          user: { id: 'u-teacher', email: 'teacher@school.gr', identities: [{}] },
          session: { access_token: 'tok' },
        },
        error: null,
      });

      expect(
        await signUpAdultAccount(makeSignUp({ role: 'teacher', displayName: 'Sofia' })),
      ).toEqual({ ok: false, error: 'Membership failed' });
      expect(
        await signUpAdultAccount(makeSignUp({ role: 'teacher', displayName: 'Sofia' })),
      ).toEqual({
        ok: true,
        user: { userId: 'u-teacher', email: 'teacher@school.gr' },
      });

      mocks.api.signUp
        .mockRejectedValueOnce(new Error('Signup offline'))
        .mockRejectedValueOnce('raw-throw');
      expect(await signUpAdultAccount(makeSignUp())).toEqual({
        ok: false,
        error: 'Signup offline',
      });
      expect(await signUpAdultAccount(makeSignUp())).toEqual({
        ok: false,
        error: 'Could not create account.',
      });
    });
  });

  describe('resendVerificationEmail, signOutAccount & ensureAdultBootstrap', () => {
    it('covers resendVerificationEmail and signOutAccount branches', async () => {
      mocks.supabaseRef.current = null;
      expect((await resendVerificationEmail('a@b.com')).ok).toBe(false);
      await signOutAccount();
      expect(mocks.api.signOut).not.toHaveBeenCalled();

      mocks.supabaseRef.current = mocks.client;
      expect((await resendVerificationEmail('  ')).ok).toBe(false);
      expect((await resendVerificationEmail(undefined as unknown as string)).ok).toBe(false);

      mocks.api.resend
        .mockResolvedValueOnce({ error: { message: 'Rate limit' } })
        .mockResolvedValueOnce({ error: null })
        .mockRejectedValueOnce(new Error('Resend offline'))
        .mockRejectedValueOnce(42);

      expect(await resendVerificationEmail(' p@example.com ')).toEqual({
        ok: false,
        error: 'Rate limit',
      });
      expect(await resendVerificationEmail(' p@example.com ')).toEqual({ ok: true });
      expect(await resendVerificationEmail('p@example.com')).toEqual({
        ok: false,
        error: 'Resend offline',
      });
      expect(await resendVerificationEmail('p@example.com')).toEqual({
        ok: false,
        error: 'Could not resend verification email.',
      });

      mocks.api.signOut.mockResolvedValueOnce().mockRejectedValueOnce(new Error('SignOut err'));
      await signOutAccount();
      await signOutAccount();
      expect(mocks.api.signOut).toHaveBeenCalledTimes(2);
    });

    it('covers ensureAdultBootstrap role separation, existing/new family creation, and errors', async () => {
      mocks.supabaseRef.current = null;
      expect((await ensureAdultBootstrap('u-1', 'Parent', 'parent')).ok).toBe(false);

      mocks.supabaseRef.current = mocks.client;
      expect((await ensureAdultBootstrap('  ', 'Parent', 'parent')).ok).toBe(false);
      expect((await ensureAdultBootstrap(null as unknown as string, 'P', 'parent')).ok).toBe(false);

      const upsert = vi
        .fn<() => Promise<{ error: { message: string } | null }>>()
        .mockResolvedValueOnce({ error: { message: 'SEPARATE_ACCOUNT_REQUIRED' } })
        .mockResolvedValue({ error: null });
      const maybeSingle = vi
        .fn<() => Promise<{ data: { id: string } | null }>>()
        .mockResolvedValueOnce({ data: { id: 'fam-existing' } })
        .mockResolvedValue({ data: null });
      const single = vi
        .fn<() => Promise<{ data: { id?: string } | null; error: { message: string } | null }>>()
        .mockResolvedValueOnce({ data: null, error: { message: 'Family insert failed' } })
        .mockResolvedValueOnce({ data: { id: 'fam-new' }, error: null })
        .mockResolvedValueOnce({ data: {}, error: null });
      const consentInsert = vi
        .fn<(row: unknown) => Promise<{ error: null }>>()
        .mockResolvedValue({ error: null });

      mocks.api.from.mockImplementation((table: string) => {
        if (table === 'app_memberships') return { upsert };
        if (table === 'families') {
          return {
            select: () => ({ eq: () => ({ maybeSingle }) }),
            insert: () => ({ select: () => ({ single }) }),
          };
        }
        return { insert: consentInsert };
      });

      expect((await ensureAdultBootstrap('u-1', '', 'teacher')).error).toContain('separate email');
      expect(await ensureAdultBootstrap('u-1', 'Nikos', 'parent')).toEqual({
        ok: true,
        familyId: 'fam-existing',
        role: 'parent',
      });
      expect(await ensureAdultBootstrap('u-1', '', 'parent')).toEqual({
        ok: false,
        familyId: null,
        role: 'parent',
        error: 'Family insert failed',
      });
      expect(await ensureAdultBootstrap('u-1', 'Eleni', 'parent')).toEqual({
        ok: true,
        familyId: 'fam-new',
        role: 'parent',
      });
      expect(await ensureAdultBootstrap('u-1', null as unknown as string, 'parent')).toEqual({
        ok: true,
        familyId: null,
        role: 'parent',
      });

      mocks.api.from
        .mockImplementationOnce(() => {
          throw new Error('Unexpected crash');
        })
        .mockImplementationOnce(() => {
          throw 'non-error';
        });
      expect((await ensureAdultBootstrap('u-1', 'Eleni', 'parent')).error).toBe('Unexpected crash');
      expect((await ensureAdultBootstrap('u-1', 'Eleni', 'teacher')).error).toBe(
        'Account setup failed.',
      );
    });

    it('coalesces concurrent ensureAdultBootstrap calls and recovers idempotently from 23505 unique races', async () => {
      mocks.supabaseRef.current = mocks.client;
      mocks.reportAppError.mockClear();

      // 1. Same-tab concurrent calls coalesce onto a single in-flight promise
      let resolveUpsert!: (v: { error: null }) => void;
      const upsert = vi.fn<() => Promise<{ error: null }>>(
        () =>
          new Promise((resolve) => {
            resolveUpsert = resolve;
          }),
      );
      const maybeSingle = vi
        .fn<() => Promise<{ data: { id: string } | null }>>()
        .mockResolvedValue({ data: null });
      const single = vi
        .fn<() => Promise<{ data: { id: string } | null; error: null }>>()
        .mockResolvedValue({ data: { id: 'fam-coalesced' }, error: null });
      const consentInsert = vi
        .fn<(row: unknown) => Promise<{ error: null }>>()
        .mockResolvedValue({ error: null });

      mocks.api.from.mockImplementation((table: string) => {
        if (table === 'app_memberships') return { upsert };
        if (table === 'families') {
          return {
            select: () => ({ eq: () => ({ maybeSingle }) }),
            insert: () => ({ select: () => ({ single }) }),
          };
        }
        return { insert: consentInsert };
      });

      const first = ensureAdultBootstrap('u-race', 'Eleni', 'parent');
      const second = ensureAdultBootstrap('u-race', 'Eleni', 'parent');
      resolveUpsert({ error: null });
      const [res1, res2] = await Promise.all([first, second]);

      expect(res1).toEqual({ ok: true, familyId: 'fam-coalesced', role: 'parent' });
      expect(res2).toEqual({ ok: true, familyId: 'fam-coalesced', role: 'parent' });
      expect(upsert).toHaveBeenCalledTimes(1);
      expect(single).toHaveBeenCalledTimes(1);
      expect(consentInsert).toHaveBeenCalledTimes(1);
      expect(mocks.reportAppError).not.toHaveBeenCalled();

      // 2. Cross-tab 23505 families_owner_user_id_key race recovers by re-selecting existing family
      const racedUpsert = vi
        .fn<() => Promise<{ error: null }>>()
        .mockResolvedValue({ error: null });
      const racedMaybeSingle = vi
        .fn<() => Promise<{ data: { id: string } | null }>>()
        .mockResolvedValueOnce({ data: null })
        .mockResolvedValueOnce({ data: { id: 'fam-raced' } })
        .mockResolvedValueOnce({ data: null })
        .mockResolvedValueOnce({ data: null });
      const racedSingle = vi
        .fn<
          () => Promise<{
            data: null;
            error: { code?: string; message: string };
          }>
        >()
        .mockResolvedValueOnce({
          data: null,
          error: {
            code: '23505',
            message: 'duplicate key value violates unique constraint "families_owner_user_id_key"',
          },
        })
        .mockResolvedValueOnce({
          data: null,
          error: {
            message: 'duplicate key value violates unique constraint "families_owner_user_id_key"',
          },
        });
      const racedConsentInsert = vi
        .fn<(row: unknown) => Promise<{ error: null }>>()
        .mockResolvedValue({ error: null });

      mocks.api.from.mockImplementation((table: string) => {
        if (table === 'app_memberships') return { upsert: racedUpsert };
        if (table === 'families') {
          return {
            select: () => ({ eq: () => ({ maybeSingle: racedMaybeSingle }) }),
            insert: () => ({ select: () => ({ single: racedSingle }) }),
          };
        }
        return { insert: racedConsentInsert };
      });

      expect(await ensureAdultBootstrap('u-race', 'Eleni', 'parent')).toEqual({
        ok: true,
        familyId: 'fam-raced',
        role: 'parent',
      });
      expect(racedConsentInsert).not.toHaveBeenCalled();
      expect(mocks.reportAppError).not.toHaveBeenCalled();

      // If 23505 re-select still finds nothing, surface and report the error
      const unresolved = await ensureAdultBootstrap('u-race', 'Eleni', 'parent');
      expect(unresolved.ok).toBe(false);
      expect(mocks.reportAppError).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'ensure_adult_bootstrap_family' }),
      );
    });
  });
});
