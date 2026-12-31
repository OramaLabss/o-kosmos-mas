import { useState, type FormEvent } from 'react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { AdminSchoolRecord, SchoolAccessStatus, SchoolPlanTier } from '../../core/types';
import { adminUpdateSchool } from '../../services/platformAdmin';
import { showToast } from '../../store/useToastStore';
import { COUNTRY_OPTIONS, parseCsvOrLines, parseOptionalInt } from './adminUtils';

interface EditSchoolModalProps {
  school: AdminSchoolRecord | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function EditSchoolForm({
  school,
  submitting,
  onSubmittingChange,
  onClose,
  onSaved,
}: {
  school: AdminSchoolRecord;
  submitting: boolean;
  onSubmittingChange: (v: boolean) => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [editName, setEditName] = useState(school.name);
  const [editCountry, setEditCountry] = useState(school.countryCode);
  const [editStatus, setEditStatus] = useState<SchoolAccessStatus>(school.accessStatus);
  const [editPlan, setEditPlan] = useState<SchoolPlanTier>(school.planTier);
  const [editDomains, setEditDomains] = useState(school.allowedDomains.join(', '));
  const [editMaxTeachers, setEditMaxTeachers] = useState(
    school.maxTeachers != null ? String(school.maxTeachers) : '',
  );
  const [editMaxStudents, setEditMaxStudents] = useState(
    school.maxStudents != null ? String(school.maxStudents) : '',
  );
  const [editNotes, setEditNotes] = useState(school.adminNotes ?? '');

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onSubmittingChange(true);
    try {
      const parsedMaxT = parseOptionalInt(editMaxTeachers);
      const parsedMaxS = parseOptionalInt(editMaxStudents);
      const res = await adminUpdateSchool({
        schoolId: school.id,
        name: editName.trim(),
        countryCode: editCountry,
        accessStatus: editStatus,
        planTier: editPlan,
        allowedDomains: parseCsvOrLines(editDomains),
        maxTeachers: parsedMaxT,
        maxStudents: parsedMaxS,
        clearMaxTeachers: parsedMaxT === null,
        clearMaxStudents: parsedMaxS === null,
        adminNotes: editNotes,
      });
      if (!res.ok) {
        showToast({ message: 'Could not update school', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({ message: `${editName.trim()} updated`, tone: 'olive' });
      onClose();
      await onSaved();
    } finally {
      onSubmittingChange(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleEditSubmit(e)} className="mt-4 flex flex-col gap-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            School Name
          </label>
          <input
            type="text"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Country
          </label>
          <select
            value={editCountry}
            onChange={(e) => setEditCountry(e.target.value)}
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
            value={editStatus}
            onChange={(e) => setEditStatus(e.target.value as SchoolAccessStatus)}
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
            value={editPlan}
            onChange={(e) => setEditPlan(e.target.value as SchoolPlanTier)}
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
          Allowed Email Domain(s) (comma-separated)
        </label>
        <input
          type="text"
          value={editDomains}
          onChange={(e) => setEditDomains(e.target.value)}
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
            value={editMaxTeachers}
            onChange={(e) => setEditMaxTeachers(e.target.value)}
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
            value={editMaxStudents}
            onChange={(e) => setEditMaxStudents(e.target.value)}
            placeholder="Unlimited"
            className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
          Admin / Billing Notes
        </label>
        <input
          type="text"
          value={editNotes}
          onChange={(e) => setEditNotes(e.target.value)}
          className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <MythButton variant="white" size="portal" onClick={onClose}>
          Cancel
        </MythButton>
        <MythButton type="submit" variant="cobalt" size="portal" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save Changes'}
        </MythButton>
      </div>
    </form>
  );
}

export function EditSchoolModal({ school, onClose, onSaved }: EditSchoolModalProps) {
  const [submittingEdit, setSubmittingEdit] = useState(false);

  return (
    <MythModal
      open={Boolean(school)}
      onClose={() => !submittingEdit && onClose()}
      ariaLabelledBy="edit-school-modal-title"
      maxWidthClass="max-w-lg"
    >
      <h2 id="edit-school-modal-title" className="text-xl font-black text-aegean-navy">
        Edit School Access &amp; Caps
      </h2>
      {school ? (
        <EditSchoolForm
          key={school.id}
          school={school}
          submitting={submittingEdit}
          onSubmittingChange={setSubmittingEdit}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </MythModal>
  );
}
