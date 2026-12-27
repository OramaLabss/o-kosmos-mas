// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminSchoolRecord } from '../../../core/types';

const mockAdminAddSchoolEmail = vi.fn<
  (payload: { schoolId: string; email: string; role: string }) => Promise<{
    ok: boolean;
    error?: string;
    linkedExistingUser?: boolean;
  }>
>();
const mockAdminRemoveSchoolEmail = vi.fn<
  (payload: { schoolId: string; emailId: string }) => Promise<{ ok: boolean; error?: string }>
>();
const mockShowToast = vi.fn<
  (toast: { message: string; subMessage?: string; tone?: string }) => void
>();
const mockWriteText = vi.fn<(text: string) => Promise<void>>();

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return {
    Building2: Icon,
    Check: Icon,
    ChevronDown: Icon,
    ChevronUp: Icon,
    Copy: Icon,
    Globe: Icon,
    GraduationCap: Icon,
    KeyRound: Icon,
    Mail: Icon,
    Pencil: Icon,
    Trash2: Icon,
    UserPlus: Icon,
    Users: Icon,
  };
});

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
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolLogoAvatar: (props: { schoolName: string }) => <div>{props.schoolName[0]}</div>,
}));

vi.mock('../../../services/platformAdmin', () => ({
  adminAddSchoolEmail: (payload: { schoolId: string; email: string; role: string }) =>
    mockAdminAddSchoolEmail(payload),
  adminRemoveSchoolEmail: (payload: { schoolId: string; emailId: string }) =>
    mockAdminRemoveSchoolEmail(payload),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

vi.mock('../adminUtils', () => ({
  PLAN_LABELS: { pilot: 'Pilot', starter: 'Starter', school: 'School', enterprise: 'Enterprise' },
  STATUS_TONE: { active: 'olive', trial: 'gold', paused: 'locked' },
}));

import { SchoolsAdminTab } from '../SchoolsAdminTab';

const schoolWithRoster: AdminSchoolRecord = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  accessStatus: 'active',
  planTier: 'pilot',
  teacherJoinCode: 'SOPH-123',
  allowedDomains: ['stsophia.org.uk'],
  allowedEmails: [{ id: 'ae-1', email: 'eleni@gmail.com', role: 'teacher' }],
  teachers: [
    {
      userId: 't-1',
      displayName: 'Eleni K',
      email: 'eleni@stsophia.org.uk',
      role: 'school_admin',
      classCount: 2,
      studentCount: 24,
    },
    {
      userId: 't-2',
      displayName: 'Kostas M',
      email: 'kostas@stsophia.org.uk',
      role: 'teacher',
      classCount: 1,
      studentCount: 12,
    },
  ],
  teacherCount: 2,
  studentCount: 36,
  classroomCount: 3,
  maxTeachers: 5,
  maxStudents: 100,
  adminNotes: 'Renew Sept',
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const emptySchool: AdminSchoolRecord = {
  ...schoolWithRoster,
  id: 'sch-2',
  name: 'Delphi Prep',
  allowedDomains: [],
  allowedEmails: [],
  teachers: [],
  maxTeachers: null,
  maxStudents: null,
  adminNotes: null,
};

describe('SchoolsAdminTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: mockWriteText.mockResolvedValue(undefined) },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders loading and empty states', () => {
    const { rerender } = render(
      <SchoolsAdminTab
        schools={[]}
        loading
        hasDashboard={false}
        onEditSchool={vi.fn<(s: AdminSchoolRecord) => void>()}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.getByText('Loading schools...')).toBeTruthy();

    rerender(
      <SchoolsAdminTab
        schools={[]}
        loading={false}
        hasDashboard
        onEditSchool={vi.fn<(s: AdminSchoolRecord) => void>()}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.getByText('No matching schools yet')).toBeTruthy();
  });

  it('supports editing, copying join code (success & fallback), and toggling roster', async () => {
    const onEdit = vi.fn<(s: AdminSchoolRecord) => void>();
    render(
      <SchoolsAdminTab
        schools={[schoolWithRoster, emptySchool]}
        loading={false}
        hasDashboard
        onEditSchool={onEdit}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );

    expect(screen.getByText('@stsophia.org.uk')).toBeTruthy();
    expect(screen.getByText('No custom domain (email allowlist / join code)')).toBeTruthy();
    expect(screen.getByText('Renew Sept')).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    expect(onEdit).toHaveBeenCalledWith(schoolWithRoster);

    const originalSetTimeout = window.setTimeout.bind(window);
    let timerCb: (() => void) | undefined;
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout').mockImplementation((cb, ms) => {
      if (ms === 2000 && typeof cb === 'function') {
        timerCb = cb as () => void;
        return 0 as unknown as ReturnType<typeof window.setTimeout>;
      }
      return originalSetTimeout(cb, ms);
    });
    const copyButtons = screen.getAllByRole('button', { name: 'Copy Code' });
    fireEvent.click(copyButtons[0]);
    await waitFor(() => {
      expect(mockWriteText).toHaveBeenCalledWith('SOPH-123');
      expect(screen.getByText('Copied')).toBeTruthy();
    });
    act(() => {
      timerCb?.();
    });
    setTimeoutSpy.mockRestore();

    mockWriteText.mockRejectedValueOnce(new Error('No clipboard'));
    fireEvent.click(copyButtons[1]);
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Teacher Join Code: SOPH-123',
        tone: 'cobalt',
      });
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Teachers & Emails' })[0]);
    expect(screen.getByText('Linked Teachers (2)')).toBeTruthy();
    expect(screen.getByText('(School Admin)')).toBeTruthy();
    expect(screen.getByText('(Teacher)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hide Roster' }));
    expect(screen.queryByText('Linked Teachers (2)')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Teachers & Emails' })[1]);
    expect(screen.getByText('Linked Teachers (0)')).toBeTruthy();
    expect(screen.getByText('Pre-Approved Teacher Emails (0)')).toBeTruthy();
  });

  it('adds allowed emails (existing, new, blank, error) and removes emails (success & error)', async () => {
    const onRefresh = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const { container } = render(
      <SchoolsAdminTab
        schools={[schoolWithRoster]}
        loading={false}
        hasDashboard
        onEditSchool={vi.fn<(s: AdminSchoolRecord) => void>()}
        onRefresh={onRefresh}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Teachers & Emails' }));

    // Blank email guard
    fireEvent.submit(container.querySelector('form')!);
    expect(mockAdminAddSchoolEmail).not.toHaveBeenCalled();

    // Existing user linked
    mockAdminAddSchoolEmail.mockResolvedValueOnce({ ok: true, linkedExistingUser: true });
    fireEvent.change(screen.getByPlaceholderText('teacher@gmail.com'), {
      target: { value: 'maria@gmail.com' },
    });
    fireEvent.change(screen.getByLabelText('Teacher role'), {
      target: { value: 'school_admin' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approve Email' }));

    await waitFor(() => {
      expect(mockAdminAddSchoolEmail).toHaveBeenCalledWith({
        schoolId: 'sch-1',
        email: 'maria@gmail.com',
        role: 'school_admin',
      });
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Teacher email approved',
        subMessage: 'maria@gmail.com already had an account and was linked immediately.',
        tone: 'olive',
      });
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    // Future signup user
    mockAdminAddSchoolEmail.mockResolvedValueOnce({ ok: true, linkedExistingUser: false });
    fireEvent.change(screen.getByPlaceholderText('teacher@gmail.com'), {
      target: { value: 'new@gmail.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approve Email' }));
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Teacher email approved',
        subMessage: 'new@gmail.com will auto-link when they sign up.',
        tone: 'olive',
      });
    });

    // Add email error
    mockAdminAddSchoolEmail.mockResolvedValueOnce({ ok: false, error: 'Already added' });
    fireEvent.change(screen.getByPlaceholderText('teacher@gmail.com'), {
      target: { value: 'dup@gmail.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approve Email' }));
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not add teacher email',
        subMessage: 'Already added',
        tone: 'danger',
      });
    });

    // Remove email error
    mockAdminRemoveSchoolEmail.mockResolvedValueOnce({ ok: false, error: 'Cannot remove' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove eleni@gmail.com' }));
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not remove email',
        subMessage: 'Cannot remove',
        tone: 'danger',
      });
    });

    // Remove email success
    mockAdminRemoveSchoolEmail.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByRole('button', { name: 'Remove eleni@gmail.com' }));
    await waitFor(() => {
      expect(mockAdminRemoveSchoolEmail).toHaveBeenCalledWith({
        schoolId: 'sch-1',
        emailId: 'ae-1',
      });
      expect(onRefresh).toHaveBeenCalledTimes(3);
    });
  });
});
