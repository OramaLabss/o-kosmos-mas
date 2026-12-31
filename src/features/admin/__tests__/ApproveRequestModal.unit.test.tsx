// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolOnboardingRequest } from '../../../core/types';

const mockAdminReviewSchoolRequest = vi.fn<
  (payload: Record<string, unknown>) => Promise<{
    ok: boolean;
    error?: string;
    teacherJoinCode?: string;
  }>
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
  adminReviewSchoolRequest: (payload: Record<string, unknown>) =>
    mockAdminReviewSchoolRequest(payload),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

vi.mock('../adminUtils', () => ({
  parseCsvOrLines: (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  parseOptionalInt: (raw: string) => {
    const n = Number.parseInt(raw.trim(), 10);
    return Number.isNaN(n) || n < 1 ? null : n;
  },
}));

import { ApproveRequestModal } from '../ApproveRequestModal';

const baseRequest: SchoolOnboardingRequest = {
  id: 'req-1',
  schoolName: 'St. Sophia Greek School',
  countryCode: 'GB',
  requesterName: 'Eleni',
  requesterEmail: 'eleni@stsophia.org.uk',
  requestedDomain: 'stsophia.org.uk',
  estimatedTeachers: 4,
  estimatedStudents: 60,
  notes: 'Autumn cohort',
  status: 'pending',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('ApproveRequestModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('does not render modal content when request is null', () => {
    render(
      <ApproveRequestModal
        request={null}
        onClose={vi.fn<() => void>()}
        onApproved={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.queryByTestId('myth-modal')).toBeNull();
  });

  it('prefills request fields and approves with join code toast', async () => {
    const onClose = vi.fn<() => void>();
    const onApproved = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    mockAdminReviewSchoolRequest.mockResolvedValueOnce({
      ok: true,
      teacherJoinCode: 'SOPH-2026',
    });

    render(
      <ApproveRequestModal request={baseRequest} onClose={onClose} onApproved={onApproved} />,
    );

    expect(screen.getByText('Approve St. Sophia Greek School')).toBeTruthy();
    expect(screen.getByText('eleni@stsophia.org.uk')).toBeTruthy();

    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'trial' } });
    fireEvent.change(selects[1], { target: { value: 'school' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. stsophia.org.uk'), {
      target: { value: 'stsophia.org.uk, alt.org.uk' },
    });
    const spinbuttons = screen.getAllByRole('spinbutton');
    fireEvent.change(spinbuttons[0], { target: { value: '8' } });
    fireEvent.change(spinbuttons[1], { target: { value: '120' } });
    fireEvent.change(screen.getByDisplayValue('Autumn cohort'), {
      target: { value: 'Approved for pilot' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Approve & Activate School' }));

    await waitFor(() => {
      expect(mockAdminReviewSchoolRequest).toHaveBeenCalledWith({
        requestId: 'req-1',
        decision: 'approved',
        accessStatus: 'trial',
        planTier: 'school',
        allowedDomains: ['stsophia.org.uk', 'alt.org.uk'],
        maxTeachers: 8,
        maxStudents: 120,
        adminNotes: 'Approved for pilot',
      });
    });

    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'St. Sophia Greek School approved & activated!',
      subMessage: 'Teacher Join Code: SOPH-2026',
      tone: 'olive',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApproved).toHaveBeenCalledTimes(1);
  });

  it('handles approval without join code and optional fields missing on request', async () => {
    const minimalReq: SchoolOnboardingRequest = {
      ...baseRequest,
      id: 'req-2',
      requestedDomain: null,
      estimatedTeachers: null,
      estimatedStudents: null,
      notes: null,
    };
    const onClose = vi.fn<() => void>();
    const onApproved = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    mockAdminReviewSchoolRequest.mockResolvedValueOnce({ ok: true });

    render(<ApproveRequestModal request={minimalReq} onClose={onClose} onApproved={onApproved} />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve & Activate School' }));

    await waitFor(() => {
      expect(mockAdminReviewSchoolRequest).toHaveBeenCalledWith({
        requestId: 'req-2',
        decision: 'approved',
        accessStatus: 'active',
        planTier: 'pilot',
        allowedDomains: [],
        maxTeachers: null,
        maxStudents: null,
        adminNotes: '',
      });
    });

    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'St. Sophia Greek School approved & activated!',
      subMessage: undefined,
      tone: 'olive',
    });
  });

  it('shows danger toast and keeps modal open on approval failure', async () => {
    const onClose = vi.fn<() => void>();
    const onApproved = vi.fn<() => Promise<void>>();
    mockAdminReviewSchoolRequest.mockResolvedValueOnce({ ok: false, error: 'Duplicate domain' });

    render(
      <ApproveRequestModal request={baseRequest} onClose={onClose} onApproved={onApproved} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Approve & Activate School' }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not approve request',
        subMessage: 'Duplicate domain',
        tone: 'danger',
      });
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(onApproved).not.toHaveBeenCalled();
  });

  it('blocks backdrop close while submitting and allows cancel when idle', async () => {
    let resolveFn!: (v: { ok: boolean }) => void;
    mockAdminReviewSchoolRequest.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFn = resolve;
      }),
    );
    const onClose = vi.fn<() => void>();
    const onApproved = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

    render(
      <ApproveRequestModal request={baseRequest} onClose={onClose} onApproved={onApproved} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Backdrop Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Approve & Activate School' }));
    expect(screen.getByRole('button', { name: 'Approving...' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Backdrop Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    resolveFn({ ok: true });
    await waitFor(() => {
      expect(onApproved).toHaveBeenCalledTimes(1);
    });
  });
});
