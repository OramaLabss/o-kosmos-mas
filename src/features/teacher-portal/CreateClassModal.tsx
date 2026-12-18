import { useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { SchoolSummary } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

interface CreateClassModalProps {
  open: boolean;
  school: SchoolSummary;
  onClose: () => void;
}

function CreateClassForm({
  school,
  onClose,
}: {
  school: SchoolSummary;
  onClose: () => void;
}) {
  const accountDisplayName = usePlatformStore((s) => s.accountDisplayName);
  const createTeacherClassroom = usePlatformStore((s) => s.createTeacherClassroom);

  const [classNameInput, setClassNameInput] = useState('');
  const [teacherDisplayDraft, setTeacherDisplayDraft] = useState<string | null>(null);
  const [creatingClass, setCreatingClass] = useState(false);

  const teacherDisplayValue = teacherDisplayDraft ?? accountDisplayName ?? '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanClass = classNameInput.trim();
    if (!cleanClass) {
      showToast({
        message: 'Class name required',
        subMessage: 'Enter a class name such as "Year 2 – Olive Owls".',
        tone: 'danger',
      });
      return;
    }
    setCreatingClass(true);
    try {
      const res = await createTeacherClassroom({
        schoolName: school.name,
        className: cleanClass,
        teacherDisplayName: teacherDisplayValue.trim() || accountDisplayName || 'Teacher',
      });
      if (!res.ok) {
        showToast({
          message: 'Could not create classroom',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      onClose();
      showToast({
        message: `${cleanClass} created!`,
        subMessage: res.classCode
          ? `Class Invite Code: ${res.classCode}`
          : 'Your classroom is ready.',
        tone: 'olive',
      });
    } finally {
      setCreatingClass(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="new-class-modal-title" className="text-xl font-black text-aegean-navy">
            Create New Classroom
          </h2>
          <p className="text-xs font-bold text-aegean-navy-muted">
            Under {school.name} ({school.countryCode})
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close new class modal"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex flex-col gap-4">
        <div>
          <label
            htmlFor="modal-class-name"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Class Name
          </label>
          <input
            id="modal-class-name"
            type="text"
            required
            value={classNameInput}
            onChange={(e) => setClassNameInput(e.target.value)}
            placeholder="e.g. Year 3 – Aegean Dolphins"
            className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="modal-teacher-display"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Teacher Display Name
          </label>
          <input
            id="modal-teacher-display"
            type="text"
            required
            value={teacherDisplayValue}
            onChange={(e) => setTeacherDisplayDraft(e.target.value)}
            placeholder="e.g. Ms. Georgiou"
            className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <MythButton variant="white" size="portal" onClick={onClose}>
            Cancel
          </MythButton>
          <MythButton
            type="submit"
            variant="cobalt"
            size="portal"
            disabled={creatingClass}
            icon={<Plus className="h-4 w-4" />}
          >
            {creatingClass ? 'Creating...' : 'Create Classroom'}
          </MythButton>
        </div>
      </form>
    </>
  );
}

export function CreateClassModal({ open, school, onClose }: CreateClassModalProps) {
  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="new-class-modal-title"
      maxWidthClass="max-w-md"
    >
      {open ? <CreateClassForm school={school} onClose={onClose} /> : null}
    </MythModal>
  );
}
