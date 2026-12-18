import { Award, MessageSquarePlus, QrCode } from 'lucide-react';
import {
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  getCompanionLabelEl,
} from '../../components/ui/MythPrimitives';
import type { Classroom, ClassroomStudentSummary } from '../../core/types';
import type { TeacherTab } from './teacherPortalUtils';

interface ClassAvatarsPanelProps {
  classroom: Classroom;
  onSelectTab: (tab: TeacherTab) => void;
  onAwardLaurel: (student: ClassroomStudentSummary) => void;
  onOpenStoryModal: () => void;
}

export function ClassAvatarsPanel({
  classroom,
  onSelectTab,
  onAwardLaurel,
  onOpenStoryModal,
}: ClassAvatarsPanelProps) {
  return (
    <section aria-labelledby="class-avatars-heading" className="order-2 lg:col-span-5">
      <MythCard interactive={false} className="flex flex-col justify-between gap-4 p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="class-avatars-heading"
                className="text-[19px] sm:text-[21px] font-black text-aegean-navy"
              >
                Class Avatars &amp; Laurel Points
              </h2>
              <p className="text-sm font-bold text-aegean-navy-muted">
                Tap any student tile to award positive Laurel Points.
              </p>
            </div>
            <MythBadge tone="olive" className="tabular-nums">
              {classroom.totalStudents} Students
            </MythBadge>
          </div>

          {classroom.students.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-6 text-center">
              <p className="text-base font-black text-aegean-navy">No explorers connected yet</p>
              <p className="text-sm font-bold text-aegean-navy-muted">
                Share your Class Invite Link in the Parent Codes tab so families can join{' '}
                {classroom.className}.
              </p>
              <MythButton
                variant="cobalt"
                size="sm"
                icon={<QrCode className="h-4 w-4" />}
                onClick={() => onSelectTab('codes')}
              >
                Open Parent Codes
              </MythButton>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3.5">
              {classroom.students.map((student) => (
                <MythCard
                  key={student.id}
                  interactive
                  onClick={() => onAwardLaurel(student)}
                  ariaLabel={`Award Laurel Points to ${student.displayName}`}
                  className="relative flex flex-col items-center gap-2.5 p-4 text-center"
                >
                  <div className="flex w-full items-center justify-end">
                    <MythBadge tone="olive" className="tabular-nums">
                      <Award className="h-3 w-3" />
                      {student.laurelPoints}
                    </MythBadge>
                  </div>

                  <MythAvatar
                    name={student.displayName}
                    wearable={student.wearable}
                    companion={student.companion}
                    size="md"
                    preferCompanionArt={student.displayName !== 'Elena'}
                  />

                  <div>
                    <p className="text-base font-black text-aegean-navy">{student.displayName}</p>
                    <p className="text-xs font-bold text-aegean-navy-muted">
                      {student.statusLabel}
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-extrabold text-aegean-cobalt">
                      {getCompanionLabelEl(student.companion)}
                    </p>
                  </div>
                </MythCard>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2">
          <MythButton
            variant="cobalt"
            size="portal"
            className="w-full"
            icon={<MessageSquarePlus className="h-4 w-4" />}
            onClick={onOpenStoryModal}
          >
            Post Update to Class Story
          </MythButton>
        </div>
      </MythCard>
    </section>
  );
}
