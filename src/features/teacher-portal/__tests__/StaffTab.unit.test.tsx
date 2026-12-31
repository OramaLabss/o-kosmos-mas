// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolStaffMember, SchoolSummary } from '../../../core/types';

const fetchSchoolStaffMock = vi.fn<
  (schoolId: string) => Promise<{ ok: boolean; staff: SchoolStaffMember[]; error?: string }>
>();
const updateSchoolMemberStatusMock = vi.fn<
  (
    schoolId: string,
    userId: string,
    status: 'active' | 'revoked',
  ) => Promise<{ ok: boolean; error?: string }>
>();
const showToastMock = vi.fn<(payload: unknown) => void>();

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

vi.mock('../../../services/accountServices', () => ({
  fetchSchoolStaff: (schoolId: string) => fetchSchoolStaffMock(schoolId),
  updateSchoolMemberStatus: (schoolId: string, userId: string, status: 'active' | 'revoked') =>
    updateSchoolMemberStatusMock(schoolId, userId, status),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

import { StaffTab } from '../StaffTab';

const adminSchool: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-99',
  role: 'school_admin',
  accessStatus: 'active',
};

const staffList: SchoolStaffMember[] = [
  {
    userId: 'u-self',
    displayName: 'Ms. Eleni',
    role: 'school_admin',
    status: 'active',
    isSelf: true,
    classCount: 1,
    studentCount: 1,
  },
  {
    userId: 'u-active',
    displayName: 'Mr. Nikos',
    role: 'teacher',
    status: 'active',
    isSelf: false,
    classCount: 2,
    studentCount: 10,
  },
  {
    userId: 'u-revoked',
    displayName: 'Ms. Anna',
    role: 'teacher',
    status: 'revoked',
    isSelf: false,
    classCount: 0,
    studentCount: 0,
  },
];

describe('StaffTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchSchoolStaffMock.mockResolvedValue({ ok: true, staff: staffList });
    updateSchoolMemberStatusMock.mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    cleanup();
  });

  it('loads and displays staff list, supports copy and refresh toasts', async () => {
    const onCopy = vi.fn<() => void>();
    render(
      <StaffTab school={adminSchool} copiedSchoolCode onCopySchoolJoinCode={onCopy} />,
    );

    expect(screen.getByText('Loading school staff...')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Ms. Eleni')).toBeInTheDocument());

    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByText('1 Class • 1 Student')).toBeInTheDocument();
    expect(screen.getByText('2 Classes • 10 Students')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copied!' }));
    expect(onCopy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith({
        message: 'School staff refreshed',
        subMessage: '3 members loaded.',
        tone: 'olive',
      });
    });

    fetchSchoolStaffMock.mockResolvedValueOnce({ ok: true, staff: [staffList[0]] });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith({
        message: 'School staff refreshed',
        subMessage: '1 member loaded.',
        tone: 'olive',
      });
    });
  });

  it('handles empty list, error response, and rejected promises gracefully', async () => {
    fetchSchoolStaffMock.mockResolvedValueOnce({ ok: true, staff: [] });
    const { rerender } = render(
      <StaffTab
        school={{ ...adminSchool, role: 'teacher' }}
        copiedSchoolCode={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByText('No staff members found for St. Sophia.')).toBeInTheDocument(),
    );
    expect(screen.getByText('Your Role: Teacher')).toBeInTheDocument();

    fetchSchoolStaffMock.mockResolvedValueOnce({ ok: false, staff: [] });
    rerender(
      <StaffTab
        school={{ ...adminSchool, id: 'sch-2' }}
        copiedSchoolCode={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
      />,
    );
    await waitFor(() => expect(screen.getByText('Could not load school staff.')).toBeInTheDocument());

    fetchSchoolStaffMock.mockRejectedValueOnce(new Error('boom'));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(screen.getByText('Could not load school staff.')).toBeInTheDocument());

    fetchSchoolStaffMock.mockResolvedValueOnce({ ok: false, staff: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(screen.getByText('Could not load school staff.')).toBeInTheDocument());

    fetchSchoolStaffMock.mockRejectedValueOnce(new Error('boom2'));
    rerender(
      <StaffTab
        school={{ ...adminSchool, id: 'sch-3' }}
        copiedSchoolCode={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
      />,
    );
    await waitFor(() => expect(screen.getByText('Could not load school staff.')).toBeInTheDocument());
  });

  it('revokes, restores, and handles status update failures and rejections', async () => {
    render(
      <StaffTab
        school={adminSchool}
        copiedSchoolCode={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
      />,
    );
    await waitFor(() => expect(screen.getByText('Mr. Nikos')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Revoke Access' }));
    await waitFor(() => {
      expect(updateSchoolMemberStatusMock).toHaveBeenCalledWith('sch-1', 'u-active', 'revoked');
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Revoked access for Mr. Nikos',
          tone: 'gold',
        }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Restore Access' }));
    await waitFor(() => {
      expect(updateSchoolMemberStatusMock).toHaveBeenCalledWith('sch-1', 'u-revoked', 'active');
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Restored access for Ms. Anna',
          tone: 'olive',
        }),
      );
    });

    updateSchoolMemberStatusMock.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByRole('button', { name: 'Revoke Access' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not update staff access',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });

    updateSchoolMemberStatusMock.mockRejectedValueOnce(new Error('network'));
    fireEvent.click(screen.getByRole('button', { name: 'Revoke Access' }));
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Could not update staff access',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });
  });

  it('ignores load results after unmount', async () => {
    let resolveFn!: (v: { ok: boolean; staff: SchoolStaffMember[] }) => void;
    fetchSchoolStaffMock.mockReturnValueOnce(
      new Promise((r) => {
        resolveFn = r;
      }),
    );
    const { unmount } = render(
      <StaffTab
        school={adminSchool}
        copiedSchoolCode={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
      />,
    );
    unmount();
    resolveFn({ ok: true, staff: staffList });
    await Promise.resolve();
    expect(fetchSchoolStaffMock).toHaveBeenCalledTimes(1);
    expect(showToastMock).not.toHaveBeenCalled();
  });
});
