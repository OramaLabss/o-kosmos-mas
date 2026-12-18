import { useState, type FormEvent } from 'react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { SchoolAccessStatus, SchoolPlanTier } from '../../core/types';
import { adminCreateSchool } from '../../services/platformAdmin';
import { showToast } from '../../store/useToastStore';
import { COUNTRY_OPTIONS, parseCsvOrLines, parseOptionalInt } from './adminUtils';

interface CreateSchoolModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function CreateSchoolModal({ open, onClose, onCreated }: CreateSchoolModalProps) {
  const [createName, setCreateName] = useState('');
  const [createCountry, setCreateCountry] = useState('GB');
  const [createStatus, setCreateStatus] = useState<SchoolAccessStatus>('active');
  const [createPlan, setCreatePlan] = useState<SchoolPlanTier>('pilot');
  const [createDomains, setCreateDomains] = useState('');
  const [createEmails, setCreateEmails] = useState('');
  const [createMaxTeachers, setCreateMaxTeachers] = useState('');
  const [createMaxStudents, setCreateMaxStudents] = useState('');
  const [createNotes, setCreateNotes] = useState('');
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    setSubmittingCreate(true);
    try {
      const res = await adminCreateSchool({
        name: createName,
        countryCode: createCountry,
        accessStatus: createStatus,
        planTier: createPlan,
        allowedDomains: parseCsvOrLines(createDomains),
        allowedEmails: parseCsvOrLines(createEmails),
        maxTeachers: parseOptionalInt(createMaxTeachers),
        maxStudents: parseOptionalInt(createMaxStudents),
        adminNotes: createNotes,
      });
      if (!res.ok) {
        showToast({ message: 'Could not create school', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({
        message: `${createName.trim()} created!`,
        subMessage: res.teacherJoinCode ? `Teacher Join Code: ${res.teacherJoinCode}` : undefined,
        tone: 'olive',
      });
      onClose();
      setCreateName('');
      setCreateDomains('');
      setCreateEmails('');
      setCreateMaxTeachers('');
      setCreateMaxStudents('');
      setCreateNotes('');
      await onCreated();
    } finally {
      setSubmittingCreate(false);
    }
  };

  return (
    <MythModal
      open={open}
      onClose={() => !submittingCreate && onClose()}
      ariaLabelledBy="create-school-modal-title"
      maxWidthClass="max-w-lg"
    >
      <h2 id="create-school-modal-title" className="text-xl font-black text-aegean-navy">
        Onboard New School
      </h2>
      <form onSubmit={(e) => void handleCreateSubmit(e)} className="mt-4 flex flex-col gap-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              School Name
            </label>
            <input
              type="text"
              required
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder="e.g. St. Sophia Greek School"
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Country
            </label>
            <select
              value={createCountry}
              onChange={(e) => setCreateCountry(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-2.5 text-sm font-extrabold text-aegean-navy"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Access Status
            </label>
            <select
              value={createStatus}
              onChange={(e) => setCreateStatus(e.target.value as SchoolAccessStatus)}
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
            >
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="paused">Paused</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Plan Tier
            </label>
            <select
              value={createPlan}
              onChange={(e) => setCreatePlan(e.target.value as SchoolPlanTier)}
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
            Allowed Email Domain(s) — Optional (comma-separated)
          </label>
          <input
            type="text"
            value={createDomains}
            onChange={(e) => setCreateDomains(e.target.value)}
            placeholder="e.g. stsophia.org.uk"
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Pre-Approved Teacher Emails — Optional (for schools without custom domain)
          </label>
          <textarea
            rows={2}
            value={createEmails}
            onChange={(e) => setCreateEmails(e.target.value)}
            placeholder="eleni@gmail.com, nikos@outlook.com"
            className="w-full rounded-xl border-2 border-aegean-border px-3 py-2 text-sm font-bold text-aegean-navy"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Max Teachers (blank = unlimited)
            </label>
            <input
              type="number"
              min={1}
              value={createMaxTeachers}
              onChange={(e) => setCreateMaxTeachers(e.target.value)}
              placeholder="Unlimited"
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Max Students (blank = unlimited)
            </label>
            <input
              type="number"
              min={1}
              value={createMaxStudents}
              onChange={(e) => setCreateMaxStudents(e.target.value)}
              placeholder="Unlimited"
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Billing / Admin Notes (Optional)
          </label>
          <input
            type="text"
            value={createNotes}
            onChange={(e) => setCreateNotes(e.target.value)}
            placeholder="e.g. Annual invoice £350, renews Sept 2027"
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <MythButton variant="white" size="portal" onClick={onClose}>
            Cancel
          </MythButton>
          <MythButton type="submit" variant="cobalt" size="portal" disabled={submittingCreate}>
            {submittingCreate ? 'Creating...' : 'Create School'}
          </MythButton>
        </div>
      </form>
    </MythModal>
  );
}
