import { Check, LogOut, Plus, Share2 } from 'lucide-react';
import { MythBadge, MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import { SchoolBrandPill } from '../../components/ui/SchoolBrandBadge';
import type { Classroom, SchoolSummary } from '../../core/types';

interface TeacherTopHeaderProps {
  school: SchoolSummary;
  classroom: Classroom;
  classrooms: Classroom[];
  cloudSyncing: boolean;
  copiedCode: boolean;
  copiedSchoolCode: boolean;
  signingOut: boolean;
  onSelectClassroom: (classroomId: string) => void;
  onCopyClassCode: () => void;
  onCopySchoolJoinCode: () => void;
  onOpenNewClassModal: () => void;
  onSignOut: () => void;
}

export function TeacherTopHeader({
  school,
  classroom,
  classrooms,
  cloudSyncing,
  copiedCode,
  copiedSchoolCode,
  signingOut,
  onSelectClassroom,
  onCopyClassCode,
  onCopySchoolJoinCode,
  onOpenNewClassModal,
  onSignOut,
}: TeacherTopHeaderProps) {
  return (
    <header className="shrink-0 z-30 md:z-20 border-b-[2.5px] border-aegean-border bg-cycladic-white">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-1.5 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3 lg:flex-row lg:items-center lg:justify-between md:py-4 lg:px-8">
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between gap-1.5 md:hidden">
            <div className="flex min-w-0 items-center gap-1.5">
              <MythCrest primary="en" clickable />
              <MythBadge tone="gold" className="hidden sm:inline-flex">
                TEACHER
              </MythBadge>
              <div className="hidden sm:block">
                <SchoolBrandPill schoolName={school.name} logoUrl={school.logoUrl} />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <MythButton
                variant="gold"
                size="sm"
                className="min-h-[34px] px-2.5 py-1 text-xs"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={onOpenNewClassModal}
              >
                New Class
              </MythButton>
              <MythButton
                variant="white"
                size="sm"
                disabled={signingOut}
                aria-label="Sign Out"
                className="min-h-[34px] px-2.5 py-1 text-xs"
                icon={<LogOut className="h-3.5 w-3.5" />}
                onClick={onSignOut}
              >
                <span className="hidden sm:inline">Sign Out</span>
              </MythButton>
            </div>
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <select
              aria-label="Switch classroom"
              value={classroom.id}
              onChange={(e) => onSelectClassroom(e.target.value)}
              className="min-h-[34px] min-w-0 flex-1 rounded-xl border-2 border-aegean-border bg-aegean-mist px-2.5 py-1 text-xs font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className} ({c.totalStudents})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onCopyClassCode}
              className="myth-tactile myth-btn-gold inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-black tabular-nums sm:hidden"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{copiedCode ? 'Copied!' : classroom.classCode}</span>
            </button>
            <button
              type="button"
              onClick={onCopySchoolJoinCode}
              className="hidden sm:inline-flex min-h-[34px] shrink-0 items-center rounded-lg border border-olympus-gold-border bg-olympus-cream px-2 py-0.5 text-[11px] font-black text-aegean-navy tabular-nums"
            >
              {copiedSchoolCode ? 'Copied!' : school.teacherJoinCode}
            </button>
          </div>

          <h1 className="hidden sm:block text-[20px] sm:text-[24px] lg:text-[27px] font-black tracking-tight text-aegean-navy leading-tight">
            {classroom.className} • {classroom.teacherDisplayName} • {classroom.schoolName}
          </h1>
          <p className="mt-0.5 hidden sm:block text-xs sm:text-[14.5px] font-bold text-aegean-navy-muted tabular-nums">
            {classroom.totalStudents} students linked • {classroom.connectedFamilies} families
            connected • Term {classroom.activeTerm}
            {cloudSyncing ? ' • Syncing...' : ''}
          </p>
        </div>

        <div className="hidden sm:flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-3 rounded-[16px] border-[2.5px] border-olympus-gold-border bg-olympus-gold px-3.5 py-1.5 sm:py-2 text-aegean-navy shadow-[0_4px_0_#B45309]">
            <span className="text-xs sm:text-[15px] font-black tracking-wide tabular-nums">
              Class Code: {classroom.classCode}
            </span>
            <MythButton
              variant="cobalt"
              size="sm"
              icon={
                copiedCode ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />
              }
              onClick={onCopyClassCode}
            >
              {copiedCode ? 'Copied!' : 'Share'}
            </MythButton>
          </div>
        </div>
      </div>
    </header>
  );
}
