import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Copy, LogOut, Pencil, Plus, ShieldCheck } from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import {
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
} from '../../components/ui/MythPrimitives';
import { SchoolCoBrandBanner } from '../../components/ui/SchoolBrandBadge';
import type { SchoolSummary } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

interface FirstClassroomSetupViewProps {
  school: SchoolSummary;
  copiedSchoolCode: boolean;
  signingOut: boolean;
  onCopySchoolJoinCode: () => void;
  onOpenBrandingModal: () => void;
  onSignOut: () => void;
}

export function FirstClassroomSetupView({
  school,
  copiedSchoolCode,
  signingOut,
  onCopySchoolJoinCode,
  onOpenBrandingModal,
  onSignOut,
}: FirstClassroomSetupViewProps) {
  const navigate = useNavigate();
  const authUser = usePlatformStore((s) => s.authUser);
  const accountDisplayName = usePlatformStore((s) => s.accountDisplayName);
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);
  const createTeacherClassroom = usePlatformStore((s) => s.createTeacherClassroom);

  const [classNameInput, setClassNameInput] = useState('');
  const [teacherDisplayDraft, setTeacherDisplayDraft] = useState<string | null>(null);
  const [creatingClass, setCreatingClass] = useState(false);

  const teacherDisplayValue = teacherDisplayDraft ?? accountDisplayName ?? '';

  const handleCreateClassroomSubmit = async (e: FormEvent) => {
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
      setClassNameInput('');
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
    <div className="flex min-h-dvh flex-col bg-aegean-mist text-aegean-navy">
      <header className="border-b-[2.5px] border-aegean-border bg-cycladic-white">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <MythCrest primary="en" clickable />
            <MythBadge tone="gold">TEACHER PORTAL</MythBadge>
          </div>
          <div className="flex items-center gap-3">
            {authUser?.email ? (
              <span className="hidden text-xs font-extrabold text-aegean-navy-muted sm:inline">
                {authUser.email}
              </span>
            ) : null}
            <MythButton
              variant="white"
              size="sm"
              disabled={signingOut}
              icon={<LogOut className="h-4 w-4" />}
              onClick={onSignOut}
            >
              {signingOut ? 'Signing Out...' : 'Sign Out'}
            </MythButton>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col justify-center gap-5 px-4 py-8 sm:px-6">
        <SchoolCoBrandBanner
          schoolName={school.name}
          logoUrl={school.logoUrl}
          eyebrow="Registered School • Σχολείο"
          subtitle={`Teacher Join Code: ${school.teacherJoinCode}`}
          rightSlot={
            <>
              <MythButton
                variant="white"
                size="sm"
                icon={
                  copiedSchoolCode ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )
                }
                onClick={onCopySchoolJoinCode}
              >
                {copiedSchoolCode ? 'Copied' : 'Copy Code'}
              </MythButton>
              {school.accessStatus === 'paused' ? (
                <div className="rounded-xl border border-danger/50 bg-danger/20 px-2.5 py-2 text-[11px] font-extrabold text-[#FECACA]">
                  School workspace paused — contact Mythiko Chorio admin to resume new links.
                </div>
              ) : null}

              {isPlatformAdmin ? (
                <MythButton
                  variant="gold"
                  size="sm"
                  className="w-full"
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                  onClick={() => navigate('/admin')}
                >
                  Platform Admin
                </MythButton>
              ) : null}

              {school.role === 'school_admin' ? (
                <MythButton
                  variant="gold"
                  size="sm"
                  icon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={onOpenBrandingModal}
                >
                  Edit Logo
                </MythButton>
              ) : null}
            </>
          }
        />

        <MythCard interactive={false} className="flex flex-col gap-5 p-6 sm:p-8">
          <div>
            <h1 className="text-[24px] font-black tracking-tight text-aegean-navy sm:text-[28px]">
              Create Your First Classroom
            </h1>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Δημιουργία Τάξης • Set up your class to unlock Odyssey level pacing and invite
              families.
            </p>
          </div>

          <form
            onSubmit={(e) => void handleCreateClassroomSubmit(e)}
            className="flex flex-col gap-4"
          >
            <div>
              <label
                htmlFor="first-class-name"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Class Name
              </label>
              <input
                id="first-class-name"
                type="text"
                required
                value={classNameInput}
                onChange={(e) => setClassNameInput(e.target.value)}
                placeholder="e.g. Year 2 – Olive Owls"
                className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="first-teacher-display"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Teacher Display Name (Shown to Parents)
              </label>
              <input
                id="first-teacher-display"
                type="text"
                required
                value={teacherDisplayValue}
                onChange={(e) => setTeacherDisplayDraft(e.target.value)}
                placeholder="e.g. Ms. Georgiou"
                className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              />
            </div>

            <MythButton
              type="submit"
              variant="cobalt"
              size="portal"
              disabled={creatingClass}
              icon={<Plus className="h-4 w-4" />}
              className="mt-1 w-full"
            >
              {creatingClass ? 'Creating Classroom...' : 'Create Classroom'}
            </MythButton>
          </form>
        </MythCard>
        <LegalFooter className="mt-8" />
      </main>
    </div>
  );
}
