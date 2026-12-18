import { useState, type FormEvent } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  GraduationCap,
  KeyRound,
  Mail,
  Pencil,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import type { AdminSchoolRecord } from '../../core/types';
import { adminAddSchoolEmail, adminRemoveSchoolEmail } from '../../services/platformAdmin';
import { showToast } from '../../store/useToastStore';
import { PLAN_LABELS, STATUS_TONE } from './adminUtils';

interface SchoolsAdminTabProps {
  schools: readonly AdminSchoolRecord[];
  loading: boolean;
  hasDashboard: boolean;
  onEditSchool: (school: AdminSchoolRecord) => void;
  onRefresh: () => Promise<void>;
}

export function SchoolsAdminTab({
  schools,
  loading,
  hasDashboard,
  onEditSchool,
  onRefresh,
}: SchoolsAdminTabProps) {
  const [expandedSchoolId, setExpandedSchoolId] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [newEmailBySchool, setNewEmailBySchool] = useState<Record<string, string>>({});
  const [newRoleBySchool, setNewRoleBySchool] = useState<Record<string, 'teacher' | 'school_admin'>>({});
  const [addingEmailSchoolId, setAddingEmailSchoolId] = useState<string | null>(null);

  const handleCopyCode = async (schoolId: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeId(schoolId);
      window.setTimeout(() => setCopiedCodeId(null), 2000);
    } catch {
      showToast({ message: `Teacher Join Code: ${code}`, tone: 'cobalt' });
    }
  };

  const handleAddAllowedEmail = async (schoolId: string, e: FormEvent) => {
    e.preventDefault();
    const rawEmail = (newEmailBySchool[schoolId] ?? '').trim();
    if (!rawEmail) return;
    setAddingEmailSchoolId(schoolId);
    try {
      const role = newRoleBySchool[schoolId] ?? 'teacher';
      const res = await adminAddSchoolEmail({ schoolId, email: rawEmail, role });
      if (!res.ok) {
        showToast({ message: 'Could not add teacher email', subMessage: res.error, tone: 'danger' });
        return;
      }
      setNewEmailBySchool((prev) => ({ ...prev, [schoolId]: '' }));
      showToast({
        message: 'Teacher email approved',
        subMessage: res.linkedExistingUser
          ? `${rawEmail} already had an account and was linked immediately.`
          : `${rawEmail} will auto-link when they sign up.`,
        tone: 'olive',
      });
      await onRefresh();
    } finally {
      setAddingEmailSchoolId(null);
    }
  };

  const handleRemoveAllowedEmail = async (schoolId: string, emailId: string) => {
    const res = await adminRemoveSchoolEmail({ schoolId, emailId });
    if (!res.ok) {
      showToast({ message: 'Could not remove email', subMessage: res.error, tone: 'danger' });
      return;
    }
    await onRefresh();
  };

  return (
    <section className="flex flex-col gap-4">
      {loading && !hasDashboard ? (
        <MythCard interactive={false} className="p-8 text-center text-sm font-bold text-aegean-navy-muted">
          Loading schools...
        </MythCard>
      ) : schools.length === 0 ? (
        <MythCard interactive={false} className="p-8 text-center">
          <Building2 className="mx-auto h-9 w-9 text-aegean-cobalt" />
          <p className="mt-2 text-base font-black text-aegean-navy">No matching schools yet</p>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            Click &ldquo;+ Onboard New School&rdquo; to set up a school by custom domain or approved teacher emails.
          </p>
        </MythCard>
      ) : (
        schools.map((school) => {
          const isExpanded = expandedSchoolId === school.id;
          return (
            <MythCard key={school.id} interactive={false} className="flex flex-col gap-4 p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3.5">
                  <SchoolLogoAvatar schoolName={school.name} logoUrl={school.logoUrl} size="md" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-black text-aegean-navy">{school.name}</h2>
                      <MythBadge tone={STATUS_TONE[school.accessStatus]}>
                        {school.accessStatus.toUpperCase()}
                      </MythBadge>
                      <MythBadge tone="cobalt">{PLAN_LABELS[school.planTier]}</MythBadge>
                      <span className="text-xs font-extrabold text-aegean-navy-muted">
                        {school.countryCode}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold text-aegean-navy-muted">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-olympus-gold-border bg-olympus-cream px-2 py-0.5 font-mono font-black text-aegean-navy">
                        <KeyRound className="h-3 w-3 text-olympus-gold-dark" />
                        {school.teacherJoinCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(school.id, school.teacherJoinCode)}
                        className="inline-flex items-center gap-1 font-extrabold text-aegean-cobalt hover:underline"
                      >
                        {copiedCodeId === school.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedCodeId === school.id ? 'Copied' : 'Copy Code'}
                      </button>
                      <span>•</span>
                      {school.allowedDomains.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-olive-green">
                          <Globe className="h-3.5 w-3.5" />
                          {school.allowedDomains.map((d) => `@${d}`).join(', ')}
                        </span>
                      ) : (
                        <span>No custom domain (email allowlist / join code)</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Usage Counters + Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-3.5 py-2 text-xs font-extrabold tabular-nums">
                    <span className="inline-flex items-center gap-1 text-aegean-navy">
                      <GraduationCap className="h-3.5 w-3.5 text-aegean-cobalt" />
                      {school.teacherCount}
                      {school.maxTeachers != null ? `/${school.maxTeachers}` : ''} teachers
                    </span>
                    <span className="text-aegean-border">|</span>
                    <span className="inline-flex items-center gap-1 text-aegean-navy">
                      <Users className="h-3.5 w-3.5 text-olive-green" />
                      {school.studentCount}
                      {school.maxStudents != null ? `/${school.maxStudents}` : ''} students
                    </span>
                    <span className="text-aegean-border">|</span>
                    <span className="text-aegean-navy-muted">{school.classroomCount} classes</span>
                  </div>

                  <MythButton
                    variant="white"
                    size="sm"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => onEditSchool(school)}
                  >
                    Edit
                  </MythButton>
                  <MythButton
                    variant="cobalt"
                    size="sm"
                    icon={isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    onClick={() => setExpandedSchoolId(isExpanded ? null : school.id)}
                  >
                    {isExpanded ? 'Hide Roster' : 'Teachers & Emails'}
                  </MythButton>
                </div>
              </div>

              {school.adminNotes ? (
                <p className="rounded-xl border border-aegean-border bg-aegean-mist/50 px-3 py-2 text-xs font-bold text-aegean-navy-muted">
                  <strong className="text-aegean-navy">Notes:</strong> {school.adminNotes}
                </p>
              ) : null}

              {/* Expanded Roster & Pre-Approved Emails */}
              {isExpanded ? (
                <div className="grid grid-cols-1 gap-4 border-t-2 border-aegean-border pt-4 lg:grid-cols-2">
                  {/* Linked Teachers */}
                  <div className="flex flex-col gap-2.5">
                    <h3 className="text-sm font-black text-aegean-navy">
                      Linked Teachers ({school.teachers.length})
                    </h3>
                    {school.teachers.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-aegean-border bg-aegean-mist/40 p-3 text-xs font-bold text-aegean-navy-muted">
                        No teachers linked yet. Teachers with matching domain/email or the join code will appear here.
                      </p>
                    ) : (
                      school.teachers.map((t) => (
                        <div
                          key={t.userId}
                          className="flex items-center justify-between gap-2 rounded-xl border border-aegean-border bg-aegean-mist/45 px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-black text-aegean-navy">
                              {t.displayName}{' '}
                              <span className="text-xs font-bold text-aegean-cobalt">
                                ({t.role === 'school_admin' ? 'School Admin' : 'Teacher'})
                              </span>
                            </p>
                            <p className="truncate text-xs font-bold text-aegean-navy-muted">{t.email}</p>
                          </div>
                          <div className="shrink-0 text-right text-xs font-extrabold tabular-nums text-aegean-navy">
                            <div>{t.classCount} classes</div>
                            <div className="text-aegean-navy-muted">{t.studentCount} students</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Pre-Approved Teacher Emails (No Custom Domain) */}
                  <div className="flex flex-col gap-2.5">
                    <h3 className="text-sm font-black text-aegean-navy">
                      Pre-Approved Teacher Emails ({school.allowedEmails.length})
                    </h3>
                    <form
                      onSubmit={(e) => void handleAddAllowedEmail(school.id, e)}
                      className="flex flex-wrap gap-2"
                    >
                      <input
                        type="email"
                        required
                        value={newEmailBySchool[school.id] ?? ''}
                        onChange={(e) =>
                          setNewEmailBySchool((prev) => ({ ...prev, [school.id]: e.target.value }))
                        }
                        placeholder="teacher@gmail.com"
                        className="min-h-[38px] flex-1 rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-xs font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                      <select
                        aria-label="Teacher role"
                        value={newRoleBySchool[school.id] ?? 'teacher'}
                        onChange={(e) =>
                          setNewRoleBySchool((prev) => ({
                            ...prev,
                            [school.id]: e.target.value as 'teacher' | 'school_admin',
                          }))
                        }
                        className="min-h-[38px] rounded-xl border-2 border-aegean-border bg-cycladic-white px-2.5 text-xs font-extrabold text-aegean-navy"
                      >
                        <option value="teacher">Teacher</option>
                        <option value="school_admin">School Admin</option>
                      </select>
                      <MythButton
                        type="submit"
                        variant="olive"
                        size="sm"
                        disabled={addingEmailSchoolId === school.id}
                        icon={<UserPlus className="h-3.5 w-3.5" />}
                      >
                        Approve Email
                      </MythButton>
                    </form>

                    {school.allowedEmails.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-aegean-border bg-aegean-mist/40 p-3 text-xs font-bold text-aegean-navy-muted">
                        Add individual teacher emails here if this school doesn&apos;t have a custom email domain.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {school.allowedEmails.map((ae) => (
                          <div
                            key={ae.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-aegean-border bg-cycladic-white px-3 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Mail className="h-3.5 w-3.5 shrink-0 text-aegean-cobalt" />
                              <span className="truncate font-extrabold text-aegean-navy">{ae.email}</span>
                              <span className="rounded-full bg-aegean-mist px-2 py-0.5 text-[10px] font-black text-aegean-navy-muted">
                                {ae.role}
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${ae.email}`}
                              onClick={() => void handleRemoveAllowedEmail(school.id, ae.id)}
                              className="rounded-lg p-1 text-danger hover:bg-[#FEF2F2]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </MythCard>
          );
        })
      )}
    </section>
  );
}
