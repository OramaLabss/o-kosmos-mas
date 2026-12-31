// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolSummary } from '../../../core/types';

const navigateMock = vi.fn<(to: string) => void>();
const joinSchoolByCodeMock = vi.fn<
  (code: string) => Promise<{ ok: boolean; error?: string; school?: SchoolSummary }>
>();
const requestSchoolOnboardingMock = vi.fn<
  (payload: unknown) => Promise<{ ok: boolean; error?: string }>
>();
const resolveSchoolAccessMock = vi.fn<
  () => Promise<{ ok: boolean; matched?: boolean; error?: string; school?: SchoolSummary }>
>();
const showToastMock = vi.fn<(payload: unknown) => void>();

let mockState = {
  isPlatformAdmin: false,
  pendingSchoolRequest: null as {
    status: string;
    schoolName: string;
    requestedDomain?: string | null;
  } | null,
  authUser: { email: 't@school.org' } as { email?: string } | null,
  cloudSyncing: false,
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

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: typeof mockState & {
      joinSchoolByCode: typeof joinSchoolByCodeMock;
      requestSchoolOnboarding: typeof requestSchoolOnboardingMock;
      resolveSchoolAccess: typeof resolveSchoolAccessMock;
    }) => unknown,
  ) =>
    selector({
      ...mockState,
      joinSchoolByCode: joinSchoolByCodeMock,
      requestSchoolOnboarding: requestSchoolOnboardingMock,
      resolveSchoolAccess: resolveSchoolAccessMock,
    }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../teacherPortalUtils', () => ({
  COUNTRY_OPTIONS: [
    { code: 'GB', label: 'GB — United Kingdom' },
    { code: 'GR', label: 'GR — Greece' },
  ],
}));

import { TeacherOnboardingView } from '../TeacherOnboardingView';

const activeSchool: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-1',
  role: 'teacher',
  accessStatus: 'active',
};

describe('TeacherOnboardingView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = {
      isPlatformAdmin: false,
      pendingSchoolRequest: null,
      authUser: { email: 't@school.org' },
      cloudSyncing: false,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('renders admin/syncing badges, pending request view, and handles approval status checks', async () => {
    mockState = {
      isPlatformAdmin: true,
      pendingSchoolRequest: {
        status: 'pending',
        schoolName: 'Acropolis Academy',
        requestedDomain: 'acropolis.edu',
      },
      authUser: { email: 'admin@school.org' },
      cloudSyncing: true,
    };
    const onSignOut = vi.fn<() => void>();

    render(<TeacherOnboardingView signingOut={false} onSignOut={onSignOut} />);

    expect(screen.getByText('Syncing...')).toBeInTheDocument();
    expect(screen.getByText('Acropolis Academy')).toBeInTheDocument();
    expect(screen.getByText('Requested domain: @acropolis.edu')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Platform Admin' }));
    expect(navigateMock).toHaveBeenCalledWith('/admin');

    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);

    resolveSchoolAccessMock.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh Approval Status' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not check access status',
          tone: 'danger',
        }),
      );
    });

    resolveSchoolAccessMock.mockResolvedValueOnce({ ok: true, matched: false });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh Approval Status' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Still pending activation',
          tone: 'cobalt',
        }),
      );
    });

    resolveSchoolAccessMock.mockResolvedValueOnce({ ok: true, matched: true, school: activeSchool });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh Approval Status' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Welcome to St. Sophia!',
          tone: 'olive',
        }),
      );
    });
  });

  it('validates and submits join-school-by-code workflow', async () => {
    render(<TeacherOnboardingView signingOut onSignOut={vi.fn<() => void>()} />);
    expect(screen.getByRole('button', { name: 'Signing Out...' })).toBeDisabled();

    const codeInput = screen.getByLabelText('Teacher Join Code') as HTMLInputElement;
    fireEvent.change(codeInput, { target: { value: '   ' } });
    fireEvent.submit(codeInput.closest('form')!);
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Teacher join code required', tone: 'danger' }),
    );

    fireEvent.change(codeInput, { target: { value: 'sch-abc' } });
    expect(codeInput.value).toBe('SCH-ABC');

    joinSchoolByCodeMock.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(codeInput.closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not join school',
          subMessage: 'No school found for code "SCH-ABC".',
          tone: 'danger',
        }),
      );
    });

    joinSchoolByCodeMock.mockResolvedValueOnce({ ok: true, school: activeSchool });
    fireEvent.submit(codeInput.closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Joined St. Sophia!',
          tone: 'olive',
        }),
      );
    });
    expect(codeInput.value).toBe('');
  });

  it('validates and submits onboarding request including invalid number inputs and failure', async () => {
    mockState.authUser = null;
    render(<TeacherOnboardingView signingOut={false} onSignOut={vi.fn<() => void>()} />);

    const nameInput = screen.getByLabelText('School Name') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.submit(nameInput.closest('form')!);
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'School name required', tone: 'danger' }),
    );

    fireEvent.change(nameInput, { target: { value: 'My Greek School' } });
    fireEvent.change(screen.getByLabelText('Country'), { target: { value: 'GR' } });
    fireEvent.change(screen.getByLabelText('School Email Domain (Optional)'), {
      target: { value: 'school.gr' },
    });
    fireEvent.change(screen.getByLabelText('Est. Teachers'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Est. Students'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Teacher Emails / Notes (Optional)'), {
      target: { value: 'a@b.gr' },
    });

    requestSchoolOnboardingMock.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(nameInput.closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not submit request',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });

    requestSchoolOnboardingMock.mockResolvedValueOnce({ ok: true });
    fireEvent.submit(nameInput.closest('form')!);
    await waitFor(() => {
      expect(requestSchoolOnboardingMock).toHaveBeenLastCalledWith({
        schoolName: 'My Greek School',
        countryCode: 'GR',
        requestedDomain: 'school.gr',
        estimatedTeachers: null,
        estimatedStudents: null,
        notes: 'a@b.gr',
      });
    });
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: 'Onboarding request submitted!',
        tone: 'olive',
      }),
    );
    expect(nameInput.value).toBe('');

    // valid numbers and empty optional fields -> null domain/notes
    fireEvent.change(nameInput, { target: { value: 'Second School' } });
    fireEvent.change(screen.getByLabelText('Est. Teachers'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Est. Students'), { target: { value: '60' } });
    requestSchoolOnboardingMock.mockResolvedValueOnce({ ok: true });
    fireEvent.submit(nameInput.closest('form')!);
    await waitFor(() => {
      expect(requestSchoolOnboardingMock).toHaveBeenLastCalledWith({
        schoolName: 'Second School',
        countryCode: 'GR',
        requestedDomain: null,
        estimatedTeachers: 5,
        estimatedStudents: 60,
        notes: null,
      });
    });
  });

  it('hides requestedDomain line when pending request has no domain', () => {
    mockState = {
      isPlatformAdmin: false,
      pendingSchoolRequest: {
        status: 'pending',
        schoolName: 'No Domain School',
        requestedDomain: null,
      },
      authUser: null,
      cloudSyncing: false,
    };
    render(<TeacherOnboardingView signingOut={false} onSignOut={vi.fn<() => void>()} />);
    expect(screen.getByText('No Domain School')).toBeInTheDocument();
    expect(screen.queryByText(/Requested domain:/)).not.toBeInTheDocument();
  });
});
