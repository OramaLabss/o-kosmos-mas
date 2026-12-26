import { beforeEach, describe, expect, it, vi } from 'vitest';

const getSessionMock = vi.fn<() => Promise<{ data: { session: unknown } }>>();
const signInWithPasswordMock = vi.fn<
  (creds: { email: string; password: string }) => Promise<{ data: { user: unknown }; error: { message: string } | null }>
>();
const signOutMock = vi.fn<() => Promise<void>>();

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => getSessionMock(),
      signInWithPassword: (creds: { email: string; password: string }) =>
        signInWithPasswordMock(creds),
      signOut: () => signOutMock(),
    },
  },
}));

import { getCurrentAuthSession, signInWithEmail, signOutAccount } from '../authService';

describe('supabase/authService (isolated unit tests)', () => {
  beforeEach(() => {
    getSessionMock.mockReset();
    signInWithPasswordMock.mockReset();
    signOutMock.mockReset();
  });

  it('returns null when no active auth session exists', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null } });
    expect(await getCurrentAuthSession()).toBeNull();
  });

  it('returns AuthSessionSummary when an active session exists', async () => {
    getSessionMock.mockResolvedValue({
      data: {
        session: {
          user: { id: 'user-123', email: 'parent@example.com' },
        },
      },
    });
    expect(await getCurrentAuthSession()).toEqual({
      userId: 'user-123',
      email: 'parent@example.com',
    });
  });

  it('trims email and returns error message on failed sign-in', async () => {
    signInWithPasswordMock.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid login credentials' },
    });
    const res = await signInWithEmail('  Parent@Example.com ', 'secret');
    expect(signInWithPasswordMock).toHaveBeenCalledWith({
      email: 'Parent@Example.com',
      password: 'secret',
    });
    expect(res).toEqual({ ok: false, error: 'Invalid login credentials' });
  });

  it('delegates signOutAccount to supabase.auth.signOut', async () => {
    signOutMock.mockResolvedValue();
    await signOutAccount();
    expect(signOutMock).toHaveBeenCalledTimes(1);
  });
});
