// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolSummary } from '../../../core/types';

const navigateMock = vi.fn<(to: string) => void>();
const createTeacherClassroomMock = vi.fn<
  (payload: {
    schoolName: string;
    className: string;
    teacherDisplayName: string;
  }) => Promise<{ ok: boolean; error?: string; classCode?: string }>
>();
const showToastMock = vi.fn<(payload: unknown) => void>();

let mockState = {
  authUser: { email: 'teacher@school.org' } as { email?: string } | null,
  accountDisplayName: 'Ms. Eleni' as string | null,
  isPlatformAdmin: false,
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: () => <footer data-testid="legal-footer" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    onClick,
    type = 'button',
    disabled,
  }: {
    children: ReactNode;
    onClick?: () => void;
    type?: 'button' | 'submit';
    disabled?: boolean;
  }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  MythCrest: () => <div data-testid="myth-crest" />,
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolCoBrandBanner: ({
    schoolName,
    rightSlot,
  }: {
    schoolName: string;
    rightSlot?: ReactNode;
  }) => (
    <div>
      <span>{schoolName}</span>
      {rightSlot}
    </div>
  ),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: typeof mockState & { createTeacherClassroom: typeof createTeacherClassroomMock }) => unknown,
  ) => selector({ ...mockState, createTeacherClassroom: createTeacherClassroomMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

import { FirstClassroomSetupView } from '../FirstClassroomSetupView';

const adminSchool: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-77',
  role: 'school_admin',
  accessStatus: 'paused',
};

describe('FirstClassroomSetupView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = {
      authUser: { email: 'teacher@school.org' },
      accountDisplayName: 'Ms. Eleni',
      isPlatformAdmin: true,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('renders admin/paused controls and triggers copy, branding, admin nav, and sign out', () => {
    const onCopy = vi.fn<() => void>();
    const onBranding = vi.fn<() => void>();
    const onSignOut = vi.fn<() => void>();

    render(
      <FirstClassroomSetupView
        school={adminSchool}
        copiedSchoolCode
        signingOut={false}
        onCopySchoolJoinCode={onCopy}
        onOpenBrandingModal={onBranding}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.getByText('teacher@school.org')).toBeInTheDocument();
    expect(screen.getByText(/School workspace paused/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copied' }));
    expect(onCopy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Platform Admin' }));
    expect(navigateMock).toHaveBeenCalledWith('/admin');

    fireEvent.click(screen.getByRole('button', { name: 'Edit Logo' }));
    expect(onBranding).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('validates blank class name, handles failed create, and creates classroom with/without code', async () => {
    mockState = {
      authUser: null,
      accountDisplayName: null,
      isPlatformAdmin: false,
    };

    render(
      <FirstClassroomSetupView
        school={{ ...adminSchool, role: 'teacher', accessStatus: 'active' }}
        copiedSchoolCode={false}
        signingOut
        onCopySchoolJoinCode={vi.fn<() => void>()}
        onOpenBrandingModal={vi.fn<() => void>()}
        onSignOut={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Signing Out...' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Platform Admin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Logo' })).not.toBeInTheDocument();

    const classInput = screen.getByLabelText('Class Name') as HTMLInputElement;
    fireEvent.change(classInput, { target: { value: '   ' } });
    fireEvent.submit(classInput.closest('form')!);
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Class name required', tone: 'danger' }),
    );

    fireEvent.change(classInput, { target: { value: 'Year 2 Owls' } });
    fireEvent.change(screen.getByLabelText(/Teacher Display Name/), { target: { value: '   ' } });
    createTeacherClassroomMock.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(classInput.closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not create classroom',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });

    createTeacherClassroomMock.mockResolvedValueOnce({ ok: true, classCode: 'MYT-88' });
    fireEvent.submit(classInput.closest('form')!);
    await waitFor(() => {
      expect(createTeacherClassroomMock).toHaveBeenLastCalledWith({
        schoolName: 'St. Sophia',
        className: 'Year 2 Owls',
        teacherDisplayName: 'Teacher',
      });
    });
    expect(showToastMock).toHaveBeenLastCalledWith({
      message: 'Year 2 Owls created!',
      subMessage: 'Class Invite Code: MYT-88',
      tone: 'olive',
    });
    expect(classInput.value).toBe('');

    fireEvent.change(classInput, { target: { value: 'Year 3' } });
    createTeacherClassroomMock.mockResolvedValueOnce({ ok: true });
    fireEvent.submit(classInput.closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith({
        message: 'Year 3 created!',
        subMessage: 'Your classroom is ready.',
        tone: 'olive',
      });
    });
  });
});
