import { useState, type FormEvent } from 'react';
import { Award, X } from 'lucide-react';
import { MythAvatar, MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { ClassroomStudentSummary, LaurelSkill } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { LAUREL_SKILLS } from './teacherPortalUtils';

interface LaurelAwardModalProps {
  student: ClassroomStudentSummary | null;
  onClose: () => void;
}

function LaurelAwardForm({
  student,
  onClose,
}: {
  student: ClassroomStudentSummary;
  onClose: () => void;
}) {
  const awardLaurelPoints = usePlatformStore((s) => s.awardLaurelPoints);
  const [selectedSkill, setSelectedSkill] = useState<LaurelSkill>('Perseverance');
  const [awardNote, setAwardNote] = useState('');

  const handleAwardSubmit = (e: FormEvent) => {
    e.preventDefault();
    awardLaurelPoints(student.id, selectedSkill, 1, awardNote);
    showToast({
      message: 'Laurel Point awarded!',
      subMessage: `+1 ${selectedSkill} to ${student.displayName} • Shared to Class Story.`,
      tone: 'gold',
    });
    onClose();
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MythAvatar
            name={student.displayName}
            wearable={student.wearable}
            companion={student.companion}
            size="sm"
            preferCompanionArt={student.displayName !== 'Elena'}
          />
          <div>
            <h2 id="award-laurel-title" className="text-lg font-black text-aegean-navy">
              Award Laurel Point to {student.displayName}
            </h2>
            <p className="text-xs font-bold text-aegean-navy-muted tabular-nums">
              Current total: {student.laurelPoints} Laurel Points
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close award modal"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleAwardSubmit} className="mt-4 flex flex-col gap-4">
        <div>
          <span className="mb-2 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Choose Positive Skill
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {LAUREL_SKILLS.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkill(skill.id)}
                className={`myth-tactile flex flex-col items-start rounded-[14px] p-3 text-left ${
                  selectedSkill === skill.id ? 'myth-btn-gold' : 'myth-btn-white'
                }`}
              >
                <span className="text-sm font-black">{skill.id}</span>
                <span className="mt-0.5 text-[11px] font-bold opacity-90">{skill.description}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="laurel-note-input"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Short Note for Parent Hub (Optional)
          </label>
          <input
            id="laurel-note-input"
            type="text"
            value={awardNote}
            onChange={(e) => setAwardNote(e.target.value)}
            placeholder={`e.g. Wonderful ${selectedSkill.toLowerCase()} today!`}
            className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5">
          <MythButton variant="white" size="portal" onClick={onClose}>
            Cancel
          </MythButton>
          <MythButton
            type="submit"
            variant="olive"
            size="portal"
            icon={<Award className="h-4 w-4" />}
          >
            Award +1 Laurel Point
          </MythButton>
        </div>
      </form>
    </div>
  );
}

export function LaurelAwardModal({ student, onClose }: LaurelAwardModalProps) {
  return (
    <MythModal
      open={Boolean(student)}
      onClose={onClose}
      ariaLabelledBy="award-laurel-title"
      maxWidthClass="max-w-md"
    >
      {student ? <LaurelAwardForm key={student.id} student={student} onClose={onClose} /> : null}
    </MythModal>
  );
}
