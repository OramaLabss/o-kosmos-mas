import { useState, type FormEvent } from 'react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type {
  SchoolAccessStatus,
  SchoolOnboardingRequest,
  SchoolPlanTier,
} from '../../core/types';
import { adminReviewSchoolRequest } from '../../services/platformAdmin';
import { showToast } from '../../store/useToastStore';
import { parseCsvOrLines, parseOptionalInt } from './adminUtils';

interface ApproveRequestModalProps {
  request: SchoolOnboardingRequest | null;
  onClose: () => void;
  onApproved: () => Promise<void>;
}

function ApproveRequestForm({
  request,
  submitting,
  onSubmittingChange,
  onClose,
  onApproved,
}: {
  request: SchoolOnboardingRequest;
  submitting: boolean;
  onSubmittingChange: (v: boolean) => void;
  onClose: () => void;
  onApproved: () => Promise<void>;
}) {
  const [approveStatus, setApproveStatus] = useState<SchoolAccessStatus>('active');
  const [approvePlan, setApprovePlan] = useState<SchoolPlanTier>('pilot');
  const [approveDomains, setApproveDomains] = useState(request.requestedDomain ?? '');
  const [approveMaxTeachers, setApproveMaxTeachers] = useState(
    request.estimatedTeachers ? String(Math.max(request.estimatedTeachers, 1)) : '',
  );
  const [approveMaxStudents, setApproveMaxStudents] = useState(
    request.estimatedStudents ? String(Math.max(request.estimatedStudents, 10)) : '',
  );
  const [approveNotes, setApproveNotes] = useState(request.notes ?? '');

  const handleApproveRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    onSubmittingChange(true);
    try {
      const res = await adminReviewSchoolRequest({
        requestId: request.id,
        decision: 'approved',
        accessStatus: approveStatus,
        planTier: approvePlan,
        allowedDomains: parseCsvOrLines(approveDomains),
        maxTeachers: parseOptionalInt(approveMaxTeachers),
        maxStudents: parseOptionalInt(approveMaxStudents),
        adminNotes: approveNotes,
      });
      if (!res.ok) {
        showToast({ message: 'Could not approve request', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({
        message: `${request.schoolName} approved & activated!`,
        subMessage: res.teacherJoinCode ? `Teacher Join Code: ${res.teacherJoinCode}` : undefined,
        tone: 'olive',
      });
      onClose();
      await onApproved();
    } finally {
      onSubmittingChange(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleApproveRequestSubmit(e)} className="mt-4 flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Status
          </label>
          <select
            value={approveStatus}
            onChange={(e) => setApproveStatus(e.target.value as SchoolAccessStatus)}
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
          >
            <option value="active">Active</option>
            <option value="trial">Trial</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Plan Tier
          </label>
          <select
            value={approvePlan}
            onChange={(e) => setApprovePlan(e.target.value as SchoolPlanTier)}
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
          >
            <option value="pilot">Pilot</option>
            <option value="starter">Starter</option>
            <option value="school">School</option>
            <option value="enterprise">Enterprise</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
          Allowed Email Domain(s) (leave blank if no custom domain)
        </label>
        <input
          type="text"
          value={approveDomains}
          onChange={(e) => setApproveDomains(e.target.value)}
          placeholder="e.g. stsophia.org.uk"
          className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Max Teachers
          </label>
          <input
            type="number"
            min={1}
            value={approveMaxTeachers}
            onChange={(e) => setApproveMaxTeachers(e.target.value)}
            placeholder="Unlimited"
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Max Students
          </label>
          <input
            type="number"
            min={1}
            value={approveMaxStudents}
            onChange={(e) => setApproveMaxStudents(e.target.value)}
            placeholder="Unlimited"
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
          Admin Notes
        </label>
        <input
          type="text"
          value={approveNotes}
          onChange={(e) => setApproveNotes(e.target.value)}
          className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <MythButton variant="white" size="portal" onClick={onClose}>
          Cancel
        </MythButton>
        <MythButton type="submit" variant="olive" size="portal" disabled={submitting}>
          {submitting ? 'Approving...' : 'Approve & Activate School'}
        </MythButton>
      </div>
    </form>
  );
}

export function ApproveRequestModal({
  request,
  onClose,
  onApproved,
}: ApproveRequestModalProps) {
  const [submittingReview, setSubmittingReview] = useState(false);

  return (
    <MythModal
      open={Boolean(request)}
      onClose={() => !submittingReview && onClose()}
      ariaLabelledBy="approve-request-modal-title"
      maxWidthClass="max-w-lg"
    >
      <h2 id="approve-request-modal-title" className="text-xl font-black text-aegean-navy">
        Approve {request?.schoolName}
      </h2>
      <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
        Approving creates the school workspace, generates its Teacher Join Code, and links{' '}
        <strong className="text-aegean-navy">{request?.requesterEmail}</strong> as School Admin.
      </p>
      {request ? (
        <ApproveRequestForm
          key={request.id}
          request={request}
          submitting={submittingReview}
          onSubmittingChange={setSubmittingReview}
          onClose={onClose}
          onApproved={onApproved}
        />
      ) : null}
    </MythModal>
  );
}
