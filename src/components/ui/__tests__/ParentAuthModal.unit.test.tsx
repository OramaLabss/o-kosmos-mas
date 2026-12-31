// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface MockRoomState {
  authUserId: string | null;
  authEmail: string | null;
  syncStatus: 'synced' | 'syncing' | 'error' | 'local';
}

const signInWithPasswordMock = vi.fn<
  (creds: { email: string; password: string }) => Promise<{ error: { message: string } | null }>
>();
const signUpMock = vi.fn<
  (creds: { email: string; password: string }) => Promise<{
    data: { session: object | null };
    error: { message: string } | null;
  }>
>();
const signOutMock = vi.fn<() => Promise<void>>();

const supabaseModuleMock = vi.hoisted(() => ({
  isSupabaseConfigured: true,
  supabase: null as null | {
    auth: {
      signInWithPassword: typeof signInWithPasswordMock;
      signUp: typeof signUpMock;
      signOut: typeof signOutMock;
    };
  },
}));

let mockRoomState: MockRoomState;

vi.mock('../../../lib/supabase', () => supabaseModuleMock);

vi.mock('../../../store/useRoomStore', () => ({
  useRoomStore: <T,>(selector: (state: MockRoomState) => T): T => selector(mockRoomState),
}));

import { ParentAuthModal } from '../ParentAuthModal';

describe('ParentAuthModal', () => {
  beforeEach(() => {
    signInWithPasswordMock.mockReset();
    signUpMock.mockReset();
    signOutMock.mockReset();
    supabaseModuleMock.isSupabaseConfigured = true;
    supabaseModuleMock.supabase = {
      auth: {
        signInWithPassword: signInWithPasswordMock,
        signUp: signUpMock,
        signOut: signOutMock,
      },
    };
    mockRoomState = {
      authUserId: null,
      authEmail: null,
      syncStatus: 'local',
    };
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('returns null when closed', () => {
    const { container } = render(<ParentAuthModal isOpen={false} onClose={vi.fn<() => void>()} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows local auto-save instructions when Supabase is not configured', () => {
    supabaseModuleMock.isSupabaseConfigured = false;
    supabaseModuleMock.supabase = null;
    const onClose = vi.fn<() => void>();

    render(<ParentAuthModal isOpen={true} onClose={onClose} />);

    expect(screen.getByRole('dialog', { name: 'Parent Cloud Sync Settings' })).toBeInTheDocument();
    expect(screen.getByText(/Local Auto-Save is active on this device/i)).toBeInTheDocument();
    expect(screen.getByText('VITE_SUPABASE_URL')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close Parent Settings' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on backdrop click but not when clicking inside the panel', () => {
    const onClose = vi.fn<() => void>();
    render(<ParentAuthModal isOpen={true} onClose={onClose} />);

    fireEvent.click(screen.getByText('Parent Cloud Sync'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('dialog', { name: 'Parent Cloud Sync Settings' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['synced', '✓ Room saved to Supabase Cloud'],
    ['syncing', '↻ Syncing room changes...'],
    ['error', '⚠ Saved locally (check rooms table migration)'],
    ['local', '💾 Saved locally'],
  ] as const)('renders signed-in view for syncStatus=%s', (syncStatus, expectedText) => {
    mockRoomState = {
      authUserId: 'user-1',
      authEmail: 'parent@example.com',
      syncStatus,
    };

    render(<ParentAuthModal isOpen={true} onClose={vi.fn<() => void>()} />);
    expect(screen.getByText('parent@example.com')).toBeInTheDocument();
    expect(screen.getByText(expectedText)).toBeInTheDocument();
  });

  it('falls back to "Family Account" when authEmail is null and signs out cleanly', async () => {
    mockRoomState = { authUserId: 'user-1', authEmail: null, syncStatus: 'synced' };
    signOutMock.mockResolvedValue(undefined);
    const onClose = vi.fn<() => void>();

    render(<ParentAuthModal isOpen={true} onClose={onClose} />);
    expect(screen.getByText('Family Account')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('handles sign-out rejection defensively without leaving button stuck disabled', async () => {
    mockRoomState = { authUserId: 'user-1', authEmail: 'p@example.com', syncStatus: 'synced' };
    signOutMock.mockRejectedValue(new Error('Network offline'));
    const onClose = vi.fn<() => void>();

    render(<ParentAuthModal isOpen={true} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Network offline');
    expect(screen.getByRole('button', { name: 'Sign Out' })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('handles non-Error sign-out rejection with fallback message', async () => {
    mockRoomState = { authUserId: 'user-1', authEmail: 'p@example.com', syncStatus: 'synced' };
    signOutMock.mockRejectedValue('boom');

    render(<ParentAuthModal isOpen={true} onClose={vi.fn<() => void>()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not sign out. Please try again.');
  });

  it('ignores sign-out when supabase client is unexpectedly null', () => {
    supabaseModuleMock.isSupabaseConfigured = true;
    supabaseModuleMock.supabase = null;
    mockRoomState = { authUserId: 'user-1', authEmail: 'p@example.com', syncStatus: 'local' };
    const onClose = vi.fn<() => void>();

    render(<ParentAuthModal isOpen={true} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('signs in with trimmed email and closes on success', async () => {
    signInWithPasswordMock.mockResolvedValue({ error: null });
    const onClose = vi.fn<() => void>();

    render(<ParentAuthModal isOpen={true} onClose={onClose} />);
    fireEvent.change(screen.getByPlaceholderText('Parent email'), { target: { value: '  mom@example.com  ' } });
    fireEvent.change(screen.getByPlaceholderText('Password (6+ characters)'), { target: { value: 'secret123' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Sign In & Sync Room' }).closest('form')!);

    await waitFor(() => {
      expect(signInWithPasswordMock).toHaveBeenCalledWith({ email: 'mom@example.com', password: 'secret123' });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('shows feedback when sign-in returns an auth error or throws', async () => {
    signInWithPasswordMock.mockResolvedValueOnce({ error: { message: 'Invalid login credentials' } });
    const onClose = vi.fn<() => void>();

    render(<ParentAuthModal isOpen={true} onClose={onClose} />);
    fireEvent.change(screen.getByPlaceholderText('Parent email'), { target: { value: 'mom@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Password (6+ characters)'), { target: { value: 'wrongpw' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Sign In & Sync Room' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials');
    expect(onClose).not.toHaveBeenCalled();

    signInWithPasswordMock.mockRejectedValueOnce(new Error('Request failed'));
    fireEvent.submit(screen.getByRole('button', { name: 'Sign In & Sync Room' }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed');

    signInWithPasswordMock.mockRejectedValueOnce('string-failure');
    fireEvent.submit(screen.getByRole('button', { name: 'Sign In & Sync Room' }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to connect. Please try again.');
  });

  it('ignores empty/whitespace submit or missing supabase client', () => {
    render(<ParentAuthModal isOpen={true} onClose={vi.fn<() => void>()} />);
    const form = screen.getByRole('button', { name: 'Sign In & Sync Room' }).closest('form')!;
    fireEvent.change(screen.getByPlaceholderText('Parent email'), { target: { value: '   ' } });
    fireEvent.change(screen.getByPlaceholderText('Password (6+ characters)'), { target: { value: 'secret123' } });
    fireEvent.submit(form);
    expect(signInWithPasswordMock).not.toHaveBeenCalled();

    supabaseModuleMock.supabase = null;
    fireEvent.change(screen.getByPlaceholderText('Parent email'), { target: { value: 'mom@example.com' } });
    fireEvent.submit(form);
    expect(signInWithPasswordMock).not.toHaveBeenCalled();
  });

  it('handles sign-up mode: email confirmation, immediate session close, and error feedback', async () => {
    const onClose = vi.fn<() => void>();
    render(<ParentAuthModal isOpen={true} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(screen.getByRole('button', { name: 'Create Family Account' })).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Parent email'), { target: { value: 'new@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Password (6+ characters)'), { target: { value: 'secret123' } });
    const form = screen.getByRole('button', { name: 'Create Family Account' }).closest('form')!;

    signUpMock.mockResolvedValueOnce({ data: { session: null }, error: { message: 'Email already used' } });
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent('Email already used');

    signUpMock.mockResolvedValueOnce({ data: { session: null }, error: null });
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your email to confirm your family account!');

    signUpMock.mockResolvedValueOnce({ data: { session: { id: 's1' } }, error: null });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    // Switch back to sign-in tab
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByRole('button', { name: 'Sign In & Sync Room' })).toBeInTheDocument();
  });
});
