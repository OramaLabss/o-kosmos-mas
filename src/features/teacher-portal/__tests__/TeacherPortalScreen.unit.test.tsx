// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, SchoolSummary } from '../../../core/types';

const navigateMock = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
const signOutAndResetMock = vi.fn<() => Promise<void>>(async () => undefined);
const showToastMock = vi.fn<(payload: unknown) => void>();
const copyTextToClipboardMock = vi.fn<(text: string) => Promise<boolean>>(async () => true);

let mockState: {
  school: SchoolSummary | null;
  classroom: Classroom | null;
} = { school: null, classroom: null };

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: typeof mockState & { signOutAndReset: typeof signOutAndResetMock }) => unknown,
  ) => selector({ ...mockState, signOutAndReset: signOutAndResetMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../teacherPortalUtils', () => ({
  copyTextToClipboard: (text: string) => copyTextToClipboardMock(text),
}));

vi.mock('../TeacherOnboardingView', () => ({
  TeacherOnboardingView: ({ onSignOut }: { onSignOut: () => void }) => (
    <div data-testid="onboarding-view">
      <button type="button" onClick={onSignOut}>
        SignOutOnboarding
      </button>
    </div>
  ),
}));

vi.mock('../FirstClassroomSetupView', () => ({
  FirstClassroomSetupView: ({
    copiedSchoolCode,
    onCopySchoolJoinCode,
    onOpenBrandingModal,
    onSignOut,
  }: {
    copiedSchoolCode: boolean;
    onCopySchoolJoinCode: () => void;
    onOpenBrandingModal: () => void;
    onSignOut: () => void;
  }) => (
    <div data-testid="setup-view" data-copied={String(copiedSchoolCode)}>
      <button type="button" onClick={onCopySchoolJoinCode}>
        CopyCodeSetup
      </button>
      <button type="button" onClick={onOpenBrandingModal}>
        OpenBrandingSetup
      </button>
      <button type="button" onClick={onSignOut}>
        SignOutSetup
      </button>
    </div>
  ),
}));

vi.mock('../TeacherWorkspace', () => ({
  TeacherWorkspace: ({
    copiedSchoolCode,
    onCopySchoolJoinCode,
    onOpenBrandingModal,
    onSignOut,
  }: {
    copiedSchoolCode: boolean;
    onCopySchoolJoinCode: () => void;
    onOpenBrandingModal: () => void;
    onSignOut: () => void;
  }) => (
    <div data-testid="workspace-view" data-copied={String(copiedSchoolCode)}>
      <button type="button" onClick={onCopySchoolJoinCode}>
        CopyCodeWorkspace
      </button>
      <button type="button" onClick={onOpenBrandingModal}>
        OpenBrandingWorkspace
      </button>
      <button type="button" onClick={onSignOut}>
        SignOutWorkspace
      </button>
    </div>
  ),
}));

vi.mock('../SchoolBrandingModal', () => ({
  SchoolBrandingModal: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div data-testid="branding-modal">
        <button type="button" onClick={onClose}>
          CloseBranding
        </button>
      </div>
    ) : null,
}));

import { TeacherPortalScreen } from '../TeacherPortalScreen';

const adminSchool: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-555',
  role: 'school_admin',
  accessStatus: 'active',
};

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1',
  activeTerm: 1,
  totalStudents: 1,
  connectedFamilies: 1,
  releases: {},
  students: [],
};

describe('TeacherPortalScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = { school: null, classroom: null };
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('sets surface dataset on mount, removes on unmount, and renders onboarding when no school', async () => {
    const { unmount } = render(<TeacherPortalScreen />);
    expect(document.documentElement.dataset.surface).toBe('teacher');
    expect(screen.getByTestId('onboarding-view')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'SignOutOnboarding' }));
    await waitFor(() => {
      expect(signOutAndResetMock).toHaveBeenCalledTimes(1);
      expect(navigateMock).toHaveBeenCalledWith('/welcome', { replace: true });
    });

    unmount();
    expect(document.documentElement.dataset.surface).toBeUndefined();
  });

  it('renders FirstClassroomSetupView when school exists without classroom', async () => {
    mockState = { school: adminSchool, classroom: null };
    const { rerender } = render(<TeacherPortalScreen />);

    expect(screen.getByTestId('setup-view')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'OpenBrandingSetup' }));
    expect(screen.getByTestId('branding-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'CloseBranding' }));
    expect(screen.queryByTestId('branding-modal')).not.toBeInTheDocument();

    // non-admin cannot open branding modal
    mockState = { school: { ...adminSchool, role: 'teacher' }, classroom: null };
    rerender(<TeacherPortalScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'OpenBrandingSetup' }));
    expect(screen.queryByTestId('branding-modal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'CopyCodeSetup' }));
    await waitFor(() => {
      expect(copyTextToClipboardMock).toHaveBeenCalledWith('SCH-555');
    });

    fireEvent.click(screen.getByRole('button', { name: 'SignOutSetup' }));
    await waitFor(() => expect(signOutAndResetMock).toHaveBeenCalledTimes(1));
  });

  it('renders TeacherWorkspace, copies join code with timeout reset, and toggles branding modal for admin', async () => {
    vi.useFakeTimers();
    mockState = { school: adminSchool, classroom };
    render(<TeacherPortalScreen />);

    expect(screen.getByTestId('workspace-view')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'OpenBrandingWorkspace' }));
    expect(screen.getByTestId('branding-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'CloseBranding' }));
    expect(screen.queryByTestId('branding-modal')).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'CopyCodeWorkspace' }));
      await Promise.resolve();
    });
    expect(screen.getByTestId('workspace-view')).toHaveAttribute('data-copied', 'true');
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Copied SCH-555!', tone: 'olive' }),
    );

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(screen.getByTestId('workspace-view')).toHaveAttribute('data-copied', 'false');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'SignOutWorkspace' }));
      await Promise.resolve();
    });
    expect(navigateMock).toHaveBeenCalledWith('/welcome', { replace: true });
  });
});
