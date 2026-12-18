import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import type { SchoolOnboardingRequest } from '../../core/types';
import { adminReviewSchoolRequest } from '../../services/platformAdmin';
import { showToast } from '../../store/useToastStore';

interface OnboardingRequestsTabProps {
  requests: readonly SchoolOnboardingRequest[];
  onApproveRequest: (req: SchoolOnboardingRequest) => void;
  onRefresh: () => Promise<void>;
}

export function OnboardingRequestsTab({
  requests,
  onApproveRequest,
  onRefresh,
}: OnboardingRequestsTabProps) {
  const [submittingReview, setSubmittingReview] = useState(false);

  const handleDeclineRequest = async (req: SchoolOnboardingRequest) => {
    setSubmittingReview(true);
    try {
      const res = await adminReviewSchoolRequest({
        requestId: req.id,
        decision: 'declined',
      });
      if (!res.ok) {
        showToast({ message: 'Could not decline request', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({ message: `Request for ${req.schoolName} declined`, tone: 'cobalt' });
      await onRefresh();
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      {requests.length === 0 ? (
        <MythCard interactive={false} className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-olive-green" />
          <p className="mt-2 text-base font-black text-aegean-navy">No school onboarding requests yet</p>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            When teachers submit a School Onboarding Request, it will appear here for your approval.
          </p>
        </MythCard>
      ) : (
        requests.map((req) => (
          <MythCard
            key={req.id}
            interactive={false}
            className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-aegean-navy">{req.schoolName}</h2>
                <MythBadge
                  tone={
                    req.status === 'approved'
                      ? 'olive'
                      : req.status === 'declined'
                        ? 'locked'
                        : 'gold'
                  }
                >
                  {req.status.toUpperCase()}
                </MythBadge>
                <span className="text-xs font-extrabold text-aegean-navy-muted">{req.countryCode}</span>
              </div>
              <p className="text-xs font-bold text-aegean-navy-muted">
                Requested by <strong className="text-aegean-navy">{req.requesterName}</strong> ({req.requesterEmail})
              </p>
              <div className="flex flex-wrap gap-3 text-xs font-extrabold text-aegean-cobalt">
                {req.requestedDomain ? <span>Domain: @{req.requestedDomain}</span> : <span>No custom domain</span>}
                {req.estimatedTeachers ? <span>Est. {req.estimatedTeachers} teachers</span> : null}
                {req.estimatedStudents ? <span>Est. {req.estimatedStudents} students</span> : null}
              </div>
              {req.notes ? (
                <p className="mt-1 rounded-xl border border-aegean-border bg-aegean-mist/50 px-3 py-1.5 text-xs font-bold text-aegean-navy-muted">
                  {req.notes}
                </p>
              ) : null}
            </div>

            {req.status === 'pending' ? (
              <div className="flex shrink-0 flex-wrap gap-2">
                <MythButton
                  variant="olive"
                  size="portal"
                  disabled={submittingReview}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={() => onApproveRequest(req)}
                >
                  Approve &amp; Create
                </MythButton>
                <MythButton
                  variant="white"
                  size="portal"
                  disabled={submittingReview}
                  icon={<XCircle className="h-4 w-4 text-danger" />}
                  onClick={() => void handleDeclineRequest(req)}
                >
                  Decline
                </MythButton>
              </div>
            ) : null}
          </MythCard>
        ))
      )}
    </section>
  );
}
