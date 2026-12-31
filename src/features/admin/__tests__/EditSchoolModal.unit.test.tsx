// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminSchoolRecord } from '../../../core/types';

const mockAdminUpdateSchool = vi.fn<
  (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>
>();
const mockShowToast = vi.fn<
  (toast: { message: string; subMessage?: string; tone?: string }) => void
>();

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythModal: ({
    open,
    onClose,
    children,
  }: {
    open: boolean;
    onClose: () => void;
    children: ReactNode;
  }) =>
    open ? (
      <div data-testid="myth-modal">
        <button type="button" onClick={onClose}>
          Backdrop Close
        </button>
        {children}
      </div>
    ) : null,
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
}));

vi.mock('../../../services/platformAdmin', () => ({
  adminUpdateSchool: (payload: Record<string, unknown>) => mockAdminUpdateSchool(payload),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

vi.mock('../adminUtils', () => ({
  COUNTRY_OPTIONS: [
    { code: 'GB', label: 'GB — United Kingdom' },
    { code: 'CY', label: 'CY — Cyprus' },
  ],
  parseCsvOrLines: (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  parseOptionalInt: (raw: string) => {
    const t = raw.trim();
    if (!t || !/^\d+$/.test(t)) return null;
    const n = Number.parseInt(t, 10);
    return n < 1 ? null : n;
  },
}));

import { EditSchoolModal } from '../EditSchoolModal';

const sampleSchool: AdminSchoolRecord = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  accessStatus: 'active',
  planTier: 'pilot',
  teacherJoinCode: 'SOPH-123',
  allowedDomains: ['stsophia.org.uk'],
  allowedEmails: [],
  teachers: [],
  teacherCount: 2,
  studentCount: 25,
  classroomCount: 2,
  maxTeachers: 5,
  maxStudents: 100,
  adminNotes: 'Original note',
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('EditSchoolModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('does not render when school is null', () => {
    render(
      <EditSchoolModal
        school={null}
        onClose={vi.fn<() => void>()}
        onSaved={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.queryByTestId('myth-modal')).toBeNull();
  });

  it('blocks whitespace-only school name submission (regression)', () => {
    const { container } = render(
      <EditSchoolModal
        school={sampleSchool}
        onClose={vi.fn<() => void>()}
        onSaved={vi.fn<() => Promise<void>>()}
      />,
    );
    fireEvent.change(screen.getByDisplayValue('St. Sophia'), { target: { value: '   ' } });
    fireEvent.submit(container.querySelector('form')!);
    expect(mockAdminUpdateSchool).not.toHaveBeenCalled();
  });

  it('updates school details including clearing caps to unlimited', async () => {
    const onClose = vi.fn<() => void>();
    const onSaved = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    mockAdminUpdateSchool.mockResolvedValueOnce({ ok: true });

    render(<EditSchoolModal school={sampleSchool} onClose={onClose} onSaved={onSaved} />);

    fireEvent.change(screen.getByDisplayValue('St. Sophia'), {
      target: { value: '  St. Sophia Academy ' },
    });
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'CY' } });
    fireEvent.change(selects[1], { target: { value: 'paused' } });
    fireEvent.change(selects[2], { target: { value: 'starter' } });
    fireEvent.change(screen.getByDisplayValue('stsophia.org.uk'), {
      target: { value: 'sophia.cy, sophia.org' },
    });
    const spinbuttons = screen.getAllByRole('spinbutton');
    fireEvent.change(spinbuttons[0], { target: { value: '' } });
    fireEvent.change(spinbuttons[1], { target: { value: '' } });
    fireEvent.change(screen.getByDisplayValue('Original note'), {
      target: { value: 'Updated note' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(mockAdminUpdateSchool).toHaveBeenCalledWith({
        schoolId: 'sch-1',
        name: 'St. Sophia Academy',
        countryCode: 'CY',
        accessStatus: 'paused',
        planTier: 'starter',
        allowedDomains: ['sophia.cy', 'sophia.org'],
        maxTeachers: null,
        maxStudents: null,
        clearMaxTeachers: true,
        clearMaxStudents: true,
        adminNotes: 'Updated note',
      });
    });

    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'St. Sophia Academy updated',
      tone: 'olive',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('handles null caps/notes defaults and shows danger toast on update error', async () => {
    const unlimitedSchool: AdminSchoolRecord = {
      ...sampleSchool,
      id: 'sch-2',
      maxTeachers: null,
      maxStudents: null,
      adminNotes: null,
    };
    const onClose = vi.fn<() => void>();
    const onSaved = vi.fn<() => Promise<void>>();
    mockAdminUpdateSchool.mockResolvedValueOnce({ ok: false, error: 'RPC error' });

    render(<EditSchoolModal school={unlimitedSchool} onClose={onClose} onSaved={onSaved} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not update school',
        subMessage: 'RPC error',
        tone: 'danger',
      });
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('blocks backdrop close while saving and allows close when idle', async () => {
    let resolveSave!: (v: { ok: boolean }) => void;
    mockAdminUpdateSchool.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSave = resolve;
      }),
    );
    const onClose = vi.fn<() => void>();
    const onSaved = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

    render(<EditSchoolModal school={sampleSchool} onClose={onClose} onSaved={onSaved} />);
    fireEvent.click(screen.getByRole('button', { name: 'Backdrop Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Backdrop Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    resolveSave({ ok: true });
    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
  });
});
