// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDashboardData } from '../../../core/types';
import type { AdminSection } from '../adminUtils';

const mockNavigate = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
const mockLoadDashboard = vi.fn<(showFeedback?: boolean) => Promise<void>>();
const mockHandleSilentRefresh = vi.fn<() => Promise<void>>();

interface MockPlatformState {
  authUser: { email?: string } | null;
  accountRole: 'parent' | 'teacher';
  isPlatformAdmin: boolean;
  cloudVocabularyWords: readonly unknown[];
  cloudFables: readonly unknown[];
}

let mockStoreState: MockPlatformState;
let mockAdminData: {
  dashboard: AdminDashboardData | null;
  loading: boolean;
  error: string | null;
  appErrors: readonly unknown[];
  openErrorCount: number;
  activityData: unknown;
  activityError: string | null;
  totalParents: number;
  loadDashboard: (showFeedback?: boolean) => Promise<void>;
  handleSilentRefresh: () => Promise<void>;
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return {
    Activity: Icon,
    AlertTriangle: Icon,
    ArrowLeft: Icon,
    Building2: Icon,
    ClipboardCheck: Icon,
    Plus: Icon,
    RefreshCw: Icon,
    ShieldCheck: Icon,
    Users: Icon,
  };
});

vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: () => <footer data-testid="legal-footer" />,
}));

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
  MythCrest: () => <div data-testid="crest" />,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: MockPlatformState) => unknown) => selector(mockStoreState),
}));

vi.mock('../AdminTabPanels', () => ({
  AdminTabPanels: (props: {
    section: AdminSection;
    showCreateModal: boolean;
    onCloseCreateModal: () => void;
  }) => (
    <div data-testid="admin-tab-panels" data-section={props.section}>
      <span>modal:{String(props.showCreateModal)}</span>
      <button type="button" onClick={props.onCloseCreateModal}>
        Close Modal Stub
      </button>
    </div>
  ),
}));

vi.mock('../usePlatformAdminData', () => ({
  usePlatformAdminData: () => mockAdminData,
}));

import { PlatformAdminScreen } from '../PlatformAdminScreen';

describe('PlatformAdminScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStoreState = {
      authUser: { email: 'owner@mythiko.gr' },
      accountRole: 'parent',
      isPlatformAdmin: true,
      cloudVocabularyWords: [],
      cloudFables: [],
    };
    mockAdminData = {
      dashboard: {
        schools: [{ id: 's1' } as AdminDashboardData['schools'][number]],
        requests: [],
        parents: [],
        summary: {
          totalSchools: 1,
          activeSchools: 1,
          trialSchools: 0,
          pausedSchools: 0,
          totalTeachers: 1,
          totalClassrooms: 1,
          totalStudents: 2,
          totalFamilies: 2,
          pendingRequests: 0,
        },
      },
      loading: false,
      error: null,
      appErrors: [],
      openErrorCount: 0,
      activityData: null,
      activityError: null,
      totalParents: 7,
      loadDashboard: mockLoadDashboard.mockResolvedValue(undefined),
      handleSilentRefresh: mockHandleSilentRefresh.mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('denies access to non-admin parent and navigates to /profiles', () => {
    mockStoreState.isPlatformAdmin = false;
    mockStoreState.authUser = { email: 'parent@example.com' };
    render(<PlatformAdminScreen />);

    expect(screen.getByText('Platform Admin Only')).toBeTruthy();
    expect(screen.getByText('parent@example.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Return to App' }));
    expect(mockNavigate).toHaveBeenCalledWith('/profiles', { replace: true });
  });

  it('shows Guest fallback and navigates teacher to /teacher when non-admin', () => {
    mockStoreState.isPlatformAdmin = false;
    mockStoreState.authUser = null;
    mockStoreState.accountRole = 'teacher';
    render(<PlatformAdminScreen />);

    expect(screen.getByText('Guest')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Return to App' }));
    expect(mockNavigate).toHaveBeenCalledWith('/teacher', { replace: true });
  });

  it('switches across all admin tabs, toggles create modal, and displays error banner', () => {
    mockAdminData.error = 'Service unavailable';
    mockAdminData.openErrorCount = 2;
    mockAdminData.loading = true;
    render(<PlatformAdminScreen />);

    expect(screen.getByText('owner@mythiko.gr')).toBeTruthy();
    expect(screen.getByText('Service unavailable')).toBeTruthy();
    expect(screen.getByText('School Access & Monetisation Control')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '+ Onboard New School' }));
    expect(screen.getByText('modal:true')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close Modal Stub' }));
    expect(screen.getByText('modal:false')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Parent Account Admin/ }));
    expect(screen.getByText('Family Accounts & Student Profiles')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '+ Onboard New School' })).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /Activity & Retention/ }));
    expect(screen.getByText('Player Activity, Frequency & Drop-Off Retention')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Errors & Alerts/ }));
    expect(screen.getByText('Application Errors & Diagnostics')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Game Content Audit/ }));
    expect(screen.getByText('Game Images, Translations & Scoring Audit')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /School Account Admin/ }));
    expect(screen.getByTestId('admin-tab-panels').getAttribute('data-section')).toBe('schools');
  });

  it('triggers refresh and navigates back to /profiles or /teacher based on role', () => {
    mockStoreState.authUser = null;
    mockAdminData.dashboard = null;
    const { rerender } = render(<PlatformAdminScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(mockLoadDashboard).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Back to App' }));
    expect(mockNavigate).toHaveBeenCalledWith('/profiles');

    mockStoreState.accountRole = 'teacher';
    rerender(<PlatformAdminScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to App' }));
    expect(mockNavigate).toHaveBeenCalledWith('/teacher');
  });
});
