// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigateMock = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
const showToastMock = vi.fn<(payload: unknown) => void>();
const exportCloudFamilyDataMock = vi.fn<() => Promise<{ ok: boolean; payload?: unknown; error?: string }>>();
const deleteCloudFamilyDataMock = vi.fn<() => Promise<{ ok: boolean; error?: string }>>();
const signOutAndResetMock = vi.fn<() => Promise<void>>();
const resetAccountStateMock = vi.fn<() => void>();

const supabaseState = { configured: true };
let storeState: Record<string, unknown> = {};

vi.mock('lucide-react', () => ({
  Cloud: () => <svg data-testid="icon-cloud" />,
  CloudOff: () => <svg data-testid="icon-cloud-off" />,
  Download: () => <svg data-testid="icon-download" />,
  LogOut: () => <svg data-testid="icon-logout" />,
  ShieldCheck: () => <svg data-testid="icon-shield" />,
  Trash2: () => <svg data-testid="icon-trash" />,
}));

vi.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
}));

vi.mock('../../../lib/supabase', () => ({
  get isSupabaseConfigured() {
    return supabaseState.configured;
  },
}));

vi.mock('../../../services/platformSupabase', () => ({
  exportCloudFamilyData: () => exportCloudFamilyDataMock(),
  deleteCloudFamilyData: () => deleteCloudFamilyDataMock(),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: Record<string, unknown>) => unknown) => selector(storeState),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../MythPrimitives', () => ({
  MythBadge: ({ children, tone }: { children: ReactNode; tone?: string }) => (
    <span data-testid="myth-badge" data-tone={tone}>
      {children}
    </span>
  ),
  MythButton: ({
    children,
    onClick,
    variant,
  }: {
    children: ReactNode;
    onClick?: () => void;
    variant?: string;
  }) => (
    <button type="button" data-variant={variant} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <section>{children}</section>,
  MythModal: ({
    open,
    onClose,
    children,
    ariaLabelledBy,
  }: {
    open: boolean;
    onClose: () => void;
    children: ReactNode;
    ariaLabelledBy?: string;
  }) =>
    open ? (
      <div role="dialog" aria-labelledby={ariaLabelledBy}>
        {children}
        <button type="button" onClick={onClose}>
          Backdrop Close
        </button>
      </div>
    ) : null,
}));

import { CloudAccountGdprPanel } from '../CloudAccountGdprPanel';

describe('CloudAccountGdprPanel', () => {
  const createObjectUrlMock = vi.fn<(blob: Blob) => string>();
  const revokeObjectUrlMock = vi.fn<(url: string) => void>();
  let anchorClickSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    supabaseState.configured = true;
    signOutAndResetMock.mockResolvedValue(undefined);
    exportCloudFamilyDataMock.mockResolvedValue({ ok: true, payload: { family: 'cloud' } });
    deleteCloudFamilyDataMock.mockResolvedValue({ ok: true });
    createObjectUrlMock.mockReturnValue('blob:mock-export');

    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectUrlMock });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectUrlMock });
    anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    storeState = {
      authUser: { email: 'parent@example.com' },
      cloudCatalogReady: true,
      cloudFables: [{ id: 'f1' }, { id: 'f2' }],
      cloudWordCount: 120,
      family: { parentName: 'Maria', dailyLimitMinutes: 30, bedtimeStoryTime: '20:00' },
      children: [{ id: 'c1', name: 'Nikos' }],
      signOutAndReset: signOutAndResetMock,
      resetAccountState: resetAccountStateMock,
    };
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    navigateMock.mockReset();
    showToastMock.mockReset();
    exportCloudFamilyDataMock.mockReset();
    deleteCloudFamilyDataMock.mockReset();
    signOutAndResetMock.mockReset();
    resetAccountStateMock.mockReset();
    createObjectUrlMock.mockReset();
    revokeObjectUrlMock.mockReset();
  });

  it('renders synced cloud badge, privacy links, and signed-in parent controls', () => {
    render(<CloudAccountGdprPanel role="parent" />);

    expect(screen.getByTestId('icon-cloud')).toBeInTheDocument();
    expect(screen.getByText('Synced • 2 Stories • 120 Words')).toBeInTheDocument();
    expect(screen.getByText('Signed in as parent@example.com')).toBeInTheDocument();
    expect(screen.getByText(/Parent Family Account/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Schools & Nursery Privacy' })).toHaveAttribute(
      'href',
      '/schools-privacy',
    );
    expect(screen.getByRole('button', { name: 'Export Family Data (GDPR)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Erase All Family Data' })).toBeInTheDocument();
  });

  it('renders offline badge, educator label, and hides GDPR buttons for teacher role', () => {
    storeState = { ...storeState, cloudCatalogReady: false };
    render(<CloudAccountGdprPanel role="teacher" />);

    expect(screen.getByTestId('icon-cloud-off')).toBeInTheDocument();
    expect(screen.getByText('Offline PWA Mode')).toBeInTheDocument();
    expect(screen.getByText(/School Educator Account/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export Family Data (GDPR)' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Erase All Family Data' })).not.toBeInTheDocument();
  });

  it('hides signed-in banner when authUser is null', () => {
    storeState = { ...storeState, authUser: null };
    render(<CloudAccountGdprPanel role="parent" />);

    expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign Out' })).not.toBeInTheDocument();
  });

  it('signs out, shows toast, and navigates to /welcome on Sign Out click', async () => {
    render(<CloudAccountGdprPanel role="parent" />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));

    await waitFor(() => {
      expect(signOutAndResetMock).toHaveBeenCalledTimes(1);
      expect(navigateMock).toHaveBeenCalledWith('/welcome', { replace: true });
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Signed out', tone: 'cobalt' }),
    );
  });

  it('exports cloud family data as JSON download when authenticated and configured', async () => {
    render(<CloudAccountGdprPanel role="parent" />);

    fireEvent.click(screen.getByRole('button', { name: 'Export Family Data (GDPR)' }));

    await waitFor(() => {
      expect(exportCloudFamilyDataMock).toHaveBeenCalledTimes(1);
      expect(createObjectUrlMock).toHaveBeenCalledTimes(1);
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
      expect(revokeObjectUrlMock).toHaveBeenCalledWith('blob:mock-export');
    });
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Family Data Exported (JSON)', tone: 'olive' }),
    );
  });

  it('shows danger toast and skips download when cloud export fails', async () => {
    exportCloudFamilyDataMock.mockResolvedValue({ ok: false, error: 'Network timeout' });
    render(<CloudAccountGdprPanel role="parent" />);

    fireEvent.click(screen.getByRole('button', { name: 'Export Family Data (GDPR)' }));

    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith({
        message: 'Export failed',
        subMessage: 'Network timeout',
        tone: 'danger',
      });
    });
    expect(createObjectUrlMock).not.toHaveBeenCalled();
  });

  it('exports local-demo JSON payload when signed out or Supabase not configured', async () => {
    supabaseState.configured = false;
    render(<CloudAccountGdprPanel role="parent" />);

    fireEvent.click(screen.getByRole('button', { name: 'Export Family Data (GDPR)' }));

    await waitFor(() => {
      expect(createObjectUrlMock).toHaveBeenCalledTimes(1);
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    });
    expect(exportCloudFamilyDataMock).not.toHaveBeenCalled();
    const exportedBlob = createObjectUrlMock.mock.calls[0]?.[0];
    expect(exportedBlob).toBeInstanceOf(Blob);
  });

  it('opens confirmation modal, supports cancel/close, and deletes cloud data on confirm', async () => {
    render(<CloudAccountGdprPanel role="parent" />);

    fireEvent.click(screen.getByRole('button', { name: 'Erase All Family Data' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Erase All Family Data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Backdrop Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Erase All Family Data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, Erase Everything' }));

    await waitFor(() => {
      expect(deleteCloudFamilyDataMock).toHaveBeenCalledTimes(1);
      expect(resetAccountStateMock).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Family Data Deleted', tone: 'cobalt' }),
    );
  });

  it('keeps modal open and shows danger toast when cloud deletion fails', async () => {
    deleteCloudFamilyDataMock.mockResolvedValue({ ok: false, error: 'Forbidden' });
    render(<CloudAccountGdprPanel role="parent" />);

    fireEvent.click(screen.getByRole('button', { name: 'Erase All Family Data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, Erase Everything' }));

    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith({
        message: 'Deletion failed',
        subMessage: 'Forbidden',
        tone: 'danger',
      });
    });
    expect(resetAccountStateMock).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('resets local account state directly when deleting in local-demo mode', async () => {
    storeState = { ...storeState, authUser: null };
    render(<CloudAccountGdprPanel role="parent" />);

    fireEvent.click(screen.getByRole('button', { name: 'Erase All Family Data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, Erase Everything' }));

    await waitFor(() => {
      expect(resetAccountStateMock).toHaveBeenCalledTimes(1);
    });
    expect(deleteCloudFamilyDataMock).not.toHaveBeenCalled();
  });
});
