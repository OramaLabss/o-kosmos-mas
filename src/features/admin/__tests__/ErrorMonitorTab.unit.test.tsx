// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminAppErrorLog } from '../../../services/platformAdmin';

const mockAdminUpdateErrorStatus = vi.fn<
  (errorId: string, status: 'open' | 'resolved') => Promise<{ ok: boolean; error?: string }>
>();
const mockShowToast = vi.fn<
  (toast: { message: string; subMessage?: string; tone?: string }) => void
>();

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return { Check: Icon, CheckCircle2: Icon };
});

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    onClick,
    disabled,
  }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../services/platformAdmin', () => ({
  adminUpdateErrorStatus: (errorId: string, status: 'open' | 'resolved') =>
    mockAdminUpdateErrorStatus(errorId, status),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

import { ErrorMonitorTab } from '../ErrorMonitorTab';

const openError: AdminAppErrorLog = {
  id: 'err-open',
  action: 'sync_scores',
  errorMessage: 'Database timeout',
  errorCode: '57014',
  route: '/play/agora',
  userEmail: 'nikos@example.com',
  userRole: 'parent',
  status: 'open',
  appVersion: '2.1.0',
  createdAt: '2026-03-01T10:00:00.000Z',
  context: { displayMode: 'standalone', attempt: 2 },
};

const resolvedError: AdminAppErrorLog = {
  id: 'err-res',
  action: 'load_audio',
  errorMessage: 'Audio missing',
  errorCode: null,
  route: null,
  userEmail: null,
  userRole: null,
  status: 'resolved',
  appVersion: null,
  createdAt: '2026-03-02T10:00:00.000Z',
  context: { appVersion: '2.0.0', displayMode: 'browser' },
};

const minimalError: AdminAppErrorLog = {
  id: 'err-min',
  action: 'boot',
  errorMessage: 'Unknown crash',
  errorCode: null,
  route: null,
  userEmail: null,
  userRole: null,
  status: 'open',
  appVersion: null,
  createdAt: '2026-03-03T10:00:00.000Z',
  context: {},
};

describe('ErrorMonitorTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('defaults to open filter and switches between open, resolved, and all', () => {
    render(
      <ErrorMonitorTab
        appErrors={[openError, resolvedError, minimalError]}
        openErrorCount={2}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );

    expect(screen.getByText('Captured Production Errors (2 open)')).toBeTruthy();
    expect(screen.getByText('sync_scores')).toBeTruthy();
    expect(screen.getByText('57014')).toBeTruthy();
    expect(screen.getByText('/play/agora')).toBeTruthy();
    expect(screen.getByText('Build: 2.1.0')).toBeTruthy();
    expect(screen.getByText('PWA Standalone')).toBeTruthy();
    expect(screen.getByText('Anonymous')).toBeTruthy();
    expect(screen.queryByText('load_audio')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'resolved' }));
    expect(screen.getByText('load_audio')).toBeTruthy();
    expect(screen.getByText('Build: 2.0.0')).toBeTruthy();
    expect(screen.getByText('Browser')).toBeTruthy();
    expect(screen.queryByText('sync_scores')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'all' }));
    expect(screen.getByText('sync_scores')).toBeTruthy();
    expect(screen.getByText('load_audio')).toBeTruthy();
  });

  it('renders empty states for both filtered and all views', () => {
    render(
      <ErrorMonitorTab
        appErrors={[]}
        openErrorCount={0}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.getByText('No open errors logged')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'all' }));
    expect(screen.getByText('No errors logged')).toBeTruthy();
  });

  it('resolves an open error and reopens a resolved error then refreshes', async () => {
    const onRefresh = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    mockAdminUpdateErrorStatus.mockResolvedValue({ ok: true });

    render(
      <ErrorMonitorTab
        appErrors={[openError, resolvedError]}
        openErrorCount={1}
        onRefresh={onRefresh}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    await waitFor(() => {
      expect(mockAdminUpdateErrorStatus).toHaveBeenCalledWith('err-open', 'resolved');
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: 'resolved' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reopen' }));
    await waitFor(() => {
      expect(mockAdminUpdateErrorStatus).toHaveBeenCalledWith('err-res', 'open');
      expect(onRefresh).toHaveBeenCalledTimes(2);
    });
  });

  it('shows danger toast without refreshing when status update returns ok:false (regression)', async () => {
    const onRefresh = vi.fn<() => Promise<void>>();
    mockAdminUpdateErrorStatus.mockResolvedValueOnce({ ok: false, error: 'Forbidden' });

    render(<ErrorMonitorTab appErrors={[openError]} openErrorCount={1} onRefresh={onRefresh} />);
    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not resolve error',
        subMessage: 'Forbidden',
        tone: 'danger',
      });
    });
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('shows danger toast when status update promise rejects (regression)', async () => {
    const onRefresh = vi.fn<() => Promise<void>>();
    mockAdminUpdateErrorStatus.mockRejectedValueOnce(new Error('Network down'));

    render(
      <ErrorMonitorTab appErrors={[resolvedError]} openErrorCount={0} onRefresh={onRefresh} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'resolved' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reopen' }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not reopen error',
        subMessage: 'Network down',
        tone: 'danger',
      });
    });
    expect(onRefresh).not.toHaveBeenCalled();

    mockAdminUpdateErrorStatus.mockRejectedValueOnce('string-failure');
    fireEvent.click(screen.getByRole('button', { name: 'Reopen' }));
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not reopen error',
        subMessage: undefined,
        tone: 'danger',
      });
    });

    mockAdminUpdateErrorStatus.mockResolvedValueOnce({ ok: false, error: 'Denied' });
    fireEvent.click(screen.getByRole('button', { name: 'Reopen' }));
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not reopen error',
        subMessage: 'Denied',
        tone: 'danger',
      });
    });
  });

  it('shows danger toast when resolving throws a non-Error value (regression)', async () => {
    mockAdminUpdateErrorStatus.mockRejectedValueOnce('unexpected');
    render(
      <ErrorMonitorTab
        appErrors={[openError]}
        openErrorCount={1}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not resolve error',
        subMessage: undefined,
        tone: 'danger',
      });
    });
  });
});
