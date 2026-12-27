// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolOnboardingRequest } from '../../../core/types';

const mockAdminReviewSchoolRequest = vi.fn<
  (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>
>();
const mockShowToast = vi.fn<
  (toast: { message: string; subMessage?: string; tone?: string }) => void
>();

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return { CheckCircle2: Icon, XCircle: Icon };
});

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children, tone }: { children: ReactNode; tone?: string }) => (
    <span data-tone={tone}>{children}</span>
  ),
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

vi.mock('../../../services/platformAdmin', () => ({
  adminReviewSchoolRequest: (payload: Record<string, unknown>) =>
    mockAdminReviewSchoolRequest(payload),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

import { OnboardingRequestsTab } from '../OnboardingRequestsTab';

const pendingReq: SchoolOnboardingRequest = {
  id: 'req-1',
  schoolName: 'Aegean Academy',
  countryCode: 'GB',
  requesterName: 'Nikos',
  requesterEmail: 'nikos@aegean.org.uk',
  requestedDomain: 'aegean.org.uk',
  estimatedTeachers: 5,
  estimatedStudents: 80,
  notes: 'Ready to launch',
  status: 'pending',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const approvedReq: SchoolOnboardingRequest = {
  ...pendingReq,
  id: 'req-2',
  schoolName: 'Athena School',
  requestedDomain: null,
  estimatedTeachers: null,
  estimatedStudents: null,
  notes: null,
  status: 'approved',
};

const declinedReq: SchoolOnboardingRequest = {
  ...pendingReq,
  id: 'req-3',
  schoolName: 'Sparta Prep',
  status: 'declined',
};

describe('OnboardingRequestsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders empty state when there are no requests', () => {
    render(
      <OnboardingRequestsTab
        requests={[]}
        onApproveRequest={vi.fn<(req: SchoolOnboardingRequest) => void>()}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.getByText('No school onboarding requests yet')).toBeTruthy();
  });

  it('renders pending, approved, and declined requests with appropriate badges and metadata', () => {
    const onApprove = vi.fn<(req: SchoolOnboardingRequest) => void>();
    render(
      <OnboardingRequestsTab
        requests={[pendingReq, approvedReq, declinedReq]}
        onApproveRequest={onApprove}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );

    expect(screen.getByText('PENDING').getAttribute('data-tone')).toBe('gold');
    expect(screen.getByText('APPROVED').getAttribute('data-tone')).toBe('olive');
    expect(screen.getByText('DECLINED').getAttribute('data-tone')).toBe('locked');
    expect(screen.getAllByText('Domain: @aegean.org.uk')).toHaveLength(2);
    expect(screen.getAllByText('Est. 5 teachers')).toHaveLength(2);
    expect(screen.getAllByText('Est. 80 students')).toHaveLength(2);
    expect(screen.getAllByText('Ready to launch')).toHaveLength(2);
    expect(screen.getByText('No custom domain')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Approve & Create' }));
    expect(onApprove).toHaveBeenCalledWith(pendingReq);
  });

  it('declines a pending request, shows cobalt toast, and refreshes', async () => {
    const onRefresh = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    mockAdminReviewSchoolRequest.mockResolvedValueOnce({ ok: true });

    render(
      <OnboardingRequestsTab
        requests={[pendingReq]}
        onApproveRequest={vi.fn<(req: SchoolOnboardingRequest) => void>()}
        onRefresh={onRefresh}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    await waitFor(() => {
      expect(mockAdminReviewSchoolRequest).toHaveBeenCalledWith({
        requestId: 'req-1',
        decision: 'declined',
      });
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Request for Aegean Academy declined',
        tone: 'cobalt',
      });
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it('shows danger toast without refreshing when declining fails', async () => {
    const onRefresh = vi.fn<() => Promise<void>>();
    mockAdminReviewSchoolRequest.mockResolvedValueOnce({ ok: false, error: 'Already reviewed' });

    render(
      <OnboardingRequestsTab
        requests={[pendingReq]}
        onApproveRequest={vi.fn<(req: SchoolOnboardingRequest) => void>()}
        onRefresh={onRefresh}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not decline request',
        subMessage: 'Already reviewed',
        tone: 'danger',
      });
    });
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
