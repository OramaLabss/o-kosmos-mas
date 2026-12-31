import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, RotateCcw, ShieldOff } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import type { SchoolStaffMember, SchoolSummary } from '../../core/types';
import { fetchSchoolStaff, updateSchoolMemberStatus } from '../../services/accountServices';
import { showToast } from '../../store/useToastStore';

interface StaffTabProps {
  school: SchoolSummary;
  copiedSchoolCode: boolean;
  onCopySchoolJoinCode: () => void;
}

export function StaffTab({ school, copiedSchoolCode, onCopySchoolJoinCode }: StaffTabProps) {
  const [staffMembers, setStaffMembers] = useState<SchoolStaffMember[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [updatingStaffUserId, setUpdatingStaffUserId] = useState<string | null>(null);

  const loadStaff = useCallback(
    async (showFeedback = false) => {
      setLoadingStaff(true);
      setStaffError(null);
      try {
        const res = await fetchSchoolStaff(school.id);
        if (!res.ok) {
          setStaffError(res.error ?? 'Could not load school staff.');
          return;
        }
        setStaffMembers(res.staff);
        if (showFeedback) {
          showToast({
            message: 'School staff refreshed',
            subMessage: `${res.staff.length} ${res.staff.length === 1 ? 'member' : 'members'} loaded.`,
            tone: 'olive',
          });
        }
      } catch {
        setStaffError('Could not load school staff.');
      } finally {
        setLoadingStaff(false);
      }
    },
    [school.id],
  );

  useEffect(() => {
    let cancelled = false;
    void fetchSchoolStaff(school.id)
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          setStaffError(res.error ?? 'Could not load school staff.');
          return;
        }
        setStaffError(null);
        setStaffMembers(res.staff);
      })
      .catch(() => {
        if (!cancelled) setStaffError('Could not load school staff.');
      })
      .finally(() => {
        if (!cancelled) setLoadingStaff(false);
      });
    return () => {
      cancelled = true;
    };
  }, [school.id]);

  const handleToggleStaffStatus = async (member: SchoolStaffMember) => {
    if (updatingStaffUserId || member.isSelf) return;
    const nextStatus = member.status === 'active' ? 'revoked' : 'active';
    setUpdatingStaffUserId(member.userId);
    try {
      const res = await updateSchoolMemberStatus(school.id, member.userId, nextStatus);
      if (!res.ok) {
        showToast({
          message: 'Could not update staff access',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      showToast({
        message:
          nextStatus === 'revoked'
            ? `Revoked access for ${member.displayName}`
            : `Restored access for ${member.displayName}`,
        subMessage:
          nextStatus === 'revoked'
            ? 'They can no longer access school classrooms.'
            : 'They can now access school classrooms again.',
        tone: nextStatus === 'revoked' ? 'gold' : 'olive',
      });
      await loadStaff(false);
    } catch {
      showToast({
        message: 'Could not update staff access',
        subMessage: 'Please try again.',
        tone: 'danger',
      });
    } finally {
      setUpdatingStaffUserId(null);
    }
  };

  return (
    <section className="flex flex-col gap-6">
      <MythCard
        interactive={false}
        className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div>
          <h2 className="text-[20px] font-black text-aegean-navy">
            School Staff &amp; Colleague Invites
          </h2>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            Share your School Join Code with fellow teachers at {school.name} so they can create
            their own classrooms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2.5 rounded-[16px] border-2 border-olympus-gold-border bg-olympus-cream px-3.5 py-2">
            <span className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Join Code
            </span>
            <span className="font-mono text-base font-black text-aegean-navy tabular-nums">
              {school.teacherJoinCode}
            </span>
            <MythButton
              variant="cobalt"
              size="sm"
              icon={
                copiedSchoolCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />
              }
              onClick={onCopySchoolJoinCode}
            >
              {copiedSchoolCode ? 'Copied!' : 'Copy'}
            </MythButton>
          </div>
          <MythButton
            variant="white"
            size="sm"
            disabled={loadingStaff}
            icon={<RefreshCw className={`h-3.5 w-3.5 ${loadingStaff ? 'animate-spin' : ''}`} />}
            onClick={() => void loadStaff(true)}
          >
            Refresh
          </MythButton>
        </div>
      </MythCard>

      <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-aegean-navy">
            Educator Team ({staffMembers.length})
          </h3>
          <MythBadge tone={school.role === 'school_admin' ? 'gold' : 'cobalt'}>
            Your Role: {school.role === 'school_admin' ? 'School Admin' : 'Teacher'}
          </MythBadge>
        </div>

        {loadingStaff && staffMembers.length === 0 ? (
          <p className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/40 p-6 text-center text-sm font-bold text-aegean-navy-muted">
            Loading school staff...
          </p>
        ) : staffError ? (
          <div className="rounded-2xl border-2 border-danger/30 bg-red-50 p-5 text-sm font-bold text-danger">
            {staffError}
          </div>
        ) : staffMembers.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/40 p-6 text-center text-sm font-bold text-aegean-navy-muted">
            No staff members found for {school.name}.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {staffMembers.map((member) => {
              const isRevoked = member.status === 'revoked';
              const isUpdating = updatingStaffUserId === member.userId;
              return (
                <div
                  key={member.userId}
                  className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/45 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-black text-aegean-navy">
                        {member.displayName}
                      </span>
                      {member.isSelf ? <MythBadge tone="cobalt">You</MythBadge> : null}
                      <MythBadge tone={member.role === 'school_admin' ? 'gold' : 'cobalt'}>
                        {member.role === 'school_admin' ? 'School Admin' : 'Teacher'}
                      </MythBadge>
                      <MythBadge tone={isRevoked ? 'locked' : 'olive'}>
                        {isRevoked ? 'Revoked' : 'Active'}
                      </MythBadge>
                    </div>
                    <p className="mt-1 text-xs font-bold text-aegean-navy-muted tabular-nums">
                      {member.classCount} {member.classCount === 1 ? 'Class' : 'Classes'} •{' '}
                      {member.studentCount} {member.studentCount === 1 ? 'Student' : 'Students'}
                    </p>
                  </div>

                  {school.role === 'school_admin' && !member.isSelf ? (
                    <MythButton
                      variant={isRevoked ? 'olive' : 'danger'}
                      size="sm"
                      disabled={isUpdating}
                      icon={
                        isRevoked ? (
                          <RotateCcw className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldOff className="h-3.5 w-3.5" />
                        )
                      }
                      onClick={() => void handleToggleStaffStatus(member)}
                      className="shrink-0 self-start sm:self-center"
                    >
                      {isUpdating
                        ? 'Updating...'
                        : isRevoked
                          ? 'Restore Access'
                          : 'Revoke Access'}
                    </MythButton>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </MythCard>
    </section>
  );
}
