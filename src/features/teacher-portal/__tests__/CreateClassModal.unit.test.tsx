// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolSummary } from '../../../core/types';

const createTeacherClassroomMock = vi.fn<
  (payload: {
    schoolName: string;
    className: string;
    teacherDisplayName: string;
  }) => Promise<{ ok: boolean; error?: string; classCode?: string }>
>();
const showToastMock = vi.fn<(payload: unknown) => void>();
let mockAccountDisplayName: string | null = 'Ms. Eleni';

vi.mock('../../../components/ui/MythPrimitives', () => ({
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
  MythModal: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: {
      accountDisplayName: string | null;
      createTeacherClassroom: typeof createTeacherClassroomMock;
    }) => unknown,
  ) =>
    selector({
      accountDisplayName: mockAccountDisplayName,
      createTeacherClassroom: createTeacherClassroomMock,
    }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

import { CreateClassModal } from '../CreateClassModal';

const school: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-123',
  role: 'teacher',
  accessStatus: 'active',
};

describe('CreateClassModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAccountDisplayName = 'Ms. Eleni';
  });

  afterEach(() => {
    cleanup();
  });

  it('does not render when closed', () => {
    render(<CreateClassModal open={false} school={school} onClose={vi.fn<() => void>()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('rejects blank class names with a danger toast', async () => {
    render(<CreateClassModal open school={school} onClose={vi.fn<() => void>()} />);
    const input = screen.getByLabelText('Class Name');
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Class name required', tone: 'danger' }),
      );
    });
    expect(createTeacherClassroomMock).not.toHaveBeenCalled();
  });

  it('handles failed creation response with fallback error message', async () => {
    createTeacherClassroomMock.mockResolvedValueOnce({ ok: false });
    const onClose = vi.fn<() => void>();
    render(<CreateClassModal open school={school} onClose={onClose} />);

    fireEvent.change(screen.getByLabelText('Class Name'), { target: { value: 'Year 2 Owls' } });
    fireEvent.submit(screen.getByLabelText('Class Name').closest('form')!);

    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not create classroom',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('creates classroom successfully with and without classCode and falls back to Teacher name', async () => {
    mockAccountDisplayName = null;
    createTeacherClassroomMock.mockResolvedValueOnce({ ok: true, classCode: 'MYT-9000' });
    const onClose = vi.fn<() => void>();
    render(<CreateClassModal open school={school} onClose={onClose} />);

    fireEvent.change(screen.getByLabelText('Class Name'), { target: { value: ' Year 3 ' } });
    fireEvent.change(screen.getByLabelText('Teacher Display Name'), { target: { value: '   ' } });
    fireEvent.submit(screen.getByLabelText('Class Name').closest('form')!);

    await waitFor(() => {
      expect(createTeacherClassroomMock).toHaveBeenCalledWith({
        schoolName: 'St. Sophia',
        className: 'Year 3',
        teacherDisplayName: 'Teacher',
      });
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Year 3 created!',
      subMessage: 'Class Invite Code: MYT-9000',
      tone: 'olive',
    });

    createTeacherClassroomMock.mockResolvedValueOnce({ ok: true });
    fireEvent.change(screen.getByLabelText('Teacher Display Name'), {
      target: { value: 'Mr. Nikos' },
    });
    fireEvent.submit(screen.getByLabelText('Class Name').closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith({
        message: 'Year 3 created!',
        subMessage: 'Your classroom is ready.',
        tone: 'olive',
      });
    });
  });

  it('calls onClose from header close and cancel buttons', () => {
    const onClose = vi.fn<() => void>();
    render(<CreateClassModal open school={school} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close new class modal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
