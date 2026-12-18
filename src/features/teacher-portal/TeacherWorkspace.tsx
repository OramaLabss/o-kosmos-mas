import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Link2, Pencil, ShieldCheck } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import { SchoolCoBrandBanner } from '../../components/ui/SchoolBrandBadge';
import type {
  Classroom,
  ClassroomStudentSummary,
  SchoolSummary,
} from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { TeacherMobileNav, TeacherSidebar } from './TeacherSidebar';
import { TeacherTopHeader } from './TeacherTopHeader';
import { TeacherWorkspaceModals } from './TeacherWorkspaceModals';
import { TeacherWorkspaceTabs } from './TeacherWorkspaceTabs';
import {
  VALID_TABS,
  buildInviteUrl,
  copyTextToClipboard,
  type QrFlyerTarget,
  type TeacherTab,
} from './teacherPortalUtils';

interface TeacherWorkspaceProps {
  school: SchoolSummary;
  classroom: Classroom;
  copiedSchoolCode: boolean;
  signingOut: boolean;
  onCopySchoolJoinCode: () => void;
  onOpenBrandingModal: () => void;
  onSignOut: () => void;
}

export function TeacherWorkspace({
  school,
  classroom,
  copiedSchoolCode,
  signingOut,
  onCopySchoolJoinCode,
  onOpenBrandingModal,
  onSignOut,
}: TeacherWorkspaceProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);
  const classrooms = usePlatformStore((s) => s.classrooms);
  const cloudSyncing = usePlatformStore((s) => s.cloudSyncing);
  const classStoryPosts = usePlatformStore((s) => s.classStoryPosts);
  const weeklyQuests = usePlatformStore((s) => s.weeklyQuests);
  const selectClassroom = usePlatformStore((s) => s.selectClassroom);

  const paramTab = searchParams.get('tab') as TeacherTab | null;
  const [localTab, setLocalTab] = useState<TeacherTab>(
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : 'releases',
  );
  const activeTab: TeacherTab =
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : localTab;

  const setTab = (next: TeacherTab) => {
    setLocalTab(next);
    setSearchParams(next === 'releases' ? {} : { tab: next }, { replace: true });
  };

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [showNewClassModal, setShowNewClassModal] = useState(false);
  const [awardStudent, setAwardStudent] = useState<ClassroomStudentSummary | null>(null);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [qrFlyerTarget, setQrFlyerTarget] = useState<QrFlyerTarget | null>(null);

  const activeAwardStudent =
    awardStudent && classroom.students.some((s) => s.id === awardStudent.id) ? awardStudent : null;

  const shareableClassUrl = buildInviteUrl(classroom.classCode);

  const handleSelectClassroom = (classroomId: string) => {
    setAwardStudent(null);
    void selectClassroom(classroomId);
  };

  const handleCopyClassCode = async () => {
    await copyTextToClipboard(classroom.classCode);
    setCopiedCode(true);
    showToast({
      message: `Copied ${classroom.classCode}!`,
      subMessage: 'Parents can enter this code in Parent Corner → School Sync.',
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleCopyClassInviteLink = async () => {
    await copyTextToClipboard(shareableClassUrl);
    setCopiedInviteLink(true);
    showToast({
      message: 'Class Invite Link Copied!',
      subMessage: shareableClassUrl,
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedInviteLink(false), 2200);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-aegean-mist text-aegean-navy md:flex-row">
      <TeacherSidebar
        school={school}
        classroom={classroom}
        classrooms={classrooms}
        activeTab={activeTab}
        isPlatformAdmin={isPlatformAdmin}
        weeklyQuestCount={weeklyQuests.length}
        storyPostCount={classStoryPosts.length}
        copiedSchoolCode={copiedSchoolCode}
        signingOut={signingOut}
        onSelectTab={setTab}
        onSelectClassroom={handleSelectClassroom}
        onCopySchoolJoinCode={onCopySchoolJoinCode}
        onOpenBrandingModal={onOpenBrandingModal}
        onOpenNewClassModal={() => setShowNewClassModal(true)}
        onSignOut={onSignOut}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden md:h-full">
        <TeacherTopHeader
          school={school}
          classroom={classroom}
          classrooms={classrooms}
          cloudSyncing={cloudSyncing}
          copiedCode={copiedCode}
          copiedSchoolCode={copiedSchoolCode}
          signingOut={signingOut}
          onSelectClassroom={handleSelectClassroom}
          onCopyClassCode={() => void handleCopyClassCode()}
          onCopySchoolJoinCode={onCopySchoolJoinCode}
          onOpenNewClassModal={() => setShowNewClassModal(true)}
          onSignOut={onSignOut}
        />

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1280px] px-3 py-3 sm:px-6 sm:py-5 md:py-7 lg:px-8">
            <SchoolCoBrandBanner
              schoolName={school.name}
              logoUrl={school.logoUrl}
              eyebrow="Partner School • Σχολείο"
              subtitle={`${classroom.className} • ${classroom.teacherDisplayName} • Class Code: ${classroom.classCode}`}
              className="mb-4 sm:mb-6"
              rightSlot={
                <>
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
                      variant="white"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={onOpenBrandingModal}
                    >
                      Edit School Logo
                    </MythButton>
                  ) : null}
                  <MythButton
                    variant="cobalt"
                    size="sm"
                    icon={
                      copiedInviteLink ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => void handleCopyClassInviteLink()}
                  >
                    {copiedInviteLink ? 'Invite Link Copied!' : 'Share Invite Link'}
                  </MythButton>
                </>
              }
            />

            <TeacherWorkspaceTabs
              activeTab={activeTab}
              school={school}
              classroom={classroom}
              shareableClassUrl={shareableClassUrl}
              copiedCode={copiedCode}
              copiedInviteLink={copiedInviteLink}
              copiedSchoolCode={copiedSchoolCode}
              onSelectTab={setTab}
              onAwardLaurel={(student) => setAwardStudent(student)}
              onOpenStoryModal={() => setShowStoryModal(true)}
              onCopyClassCode={() => void handleCopyClassCode()}
              onCopyClassInviteLink={() => void handleCopyClassInviteLink()}
              onCopySchoolJoinCode={onCopySchoolJoinCode}
              onOpenQrFlyer={(target) => setQrFlyerTarget(target)}
            />
          </div>
        </main>
      </div>

      <TeacherMobileNav
        activeTab={activeTab}
        totalStudents={classroom.totalStudents}
        weeklyQuestCount={weeklyQuests.length}
        storyPostCount={classStoryPosts.length}
        onSelectTab={setTab}
      />

      <TeacherWorkspaceModals
        school={school}
        classroom={classroom}
        shareableClassUrl={shareableClassUrl}
        showNewClassModal={showNewClassModal}
        awardStudent={activeAwardStudent}
        showStoryModal={showStoryModal}
        qrFlyerTarget={qrFlyerTarget}
        onCloseNewClassModal={() => setShowNewClassModal(false)}
        onCloseAwardModal={() => setAwardStudent(null)}
        onCloseStoryModal={() => setShowStoryModal(false)}
        onCloseQrFlyer={() => setQrFlyerTarget(null)}
      />
    </div>
  );
}
