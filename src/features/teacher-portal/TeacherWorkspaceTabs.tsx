import { LegalFooter } from '../../components/ui/LegalFooter';
import type {
  Classroom,
  ClassroomStudentSummary,
  SchoolSummary,
} from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { ClassOverviewTab } from './ClassOverviewTab';
import { CurriculumTab } from './CurriculumTab';
import { InviteCodesTab } from './InviteCodesTab';
import { QuestsTab } from './QuestsTab';
import { ReleasesTab } from './ReleasesTab';
import { StaffTab } from './StaffTab';
import { StoryTab } from './StoryTab';
import type { QrFlyerTarget, TeacherTab } from './teacherPortalUtils';
import { useClassroomAnalytics } from './useClassroomAnalytics';

interface TeacherWorkspaceTabsProps {
  activeTab: TeacherTab;
  school: SchoolSummary;
  classroom: Classroom;
  shareableClassUrl: string;
  copiedCode: boolean;
  copiedInviteLink: boolean;
  copiedSchoolCode: boolean;
  onSelectTab: (tab: TeacherTab) => void;
  onAwardLaurel: (student: ClassroomStudentSummary) => void;
  onOpenStoryModal: () => void;
  onCopyClassCode: () => void;
  onCopyClassInviteLink: () => void;
  onCopySchoolJoinCode: () => void;
  onOpenQrFlyer: (target: QrFlyerTarget) => void;
}

export function TeacherWorkspaceTabs({
  activeTab,
  school,
  classroom,
  shareableClassUrl,
  copiedCode,
  copiedInviteLink,
  copiedSchoolCode,
  onSelectTab,
  onAwardLaurel,
  onOpenStoryModal,
  onCopyClassCode,
  onCopyClassInviteLink,
  onCopySchoolJoinCode,
  onOpenQrFlyer,
}: TeacherWorkspaceTabsProps) {
  const children = usePlatformStore((s) => s.children);

  const {
    analytics,
    effectiveHomeworkProgress,
    learningEvents,
    loadingAnalytics,
    loadingWordMastery,
    loadAnalytics,
  } = useClassroomAnalytics(classroom.id, classroom.students, children);

  return (
    <>
      {activeTab === 'releases' ? (
        <ReleasesTab
          key={classroom.id}
          classroom={classroom}
          onSelectTab={onSelectTab}
          onAwardLaurel={onAwardLaurel}
          onOpenStoryModal={onOpenStoryModal}
        />
      ) : null}

      {activeTab === 'class' ? (
        <ClassOverviewTab
          key={classroom.id}
          school={school}
          classroom={classroom}
          analytics={analytics}
          effectiveHomeworkProgress={effectiveHomeworkProgress}
          learningEvents={learningEvents}
          loadingAnalytics={loadingAnalytics}
          loadingWordMastery={loadingWordMastery}
          onRefreshAnalytics={() => void loadAnalytics(true)}
          onSelectTab={onSelectTab}
          onAwardLaurel={onAwardLaurel}
          onOpenStoryModal={onOpenStoryModal}
        />
      ) : null}

      {activeTab === 'quests' ? <QuestsTab classroom={classroom} /> : null}

      {activeTab === 'story' ? <StoryTab classroom={classroom} /> : null}

      {activeTab === 'codes' ? (
        <InviteCodesTab
          classroom={classroom}
          shareableClassUrl={shareableClassUrl}
          copiedCode={copiedCode}
          copiedInviteLink={copiedInviteLink}
          onCopyClassCode={onCopyClassCode}
          onCopyClassInviteLink={onCopyClassInviteLink}
          onOpenQrFlyer={onOpenQrFlyer}
        />
      ) : null}

      {activeTab === 'staff' ? (
        <StaffTab
          key={school.id}
          school={school}
          copiedSchoolCode={copiedSchoolCode}
          onCopySchoolJoinCode={onCopySchoolJoinCode}
        />
      ) : null}

      {activeTab === 'curriculum' ? <CurriculumTab classroom={classroom} /> : null}

      <LegalFooter className="mt-8" />
    </>
  );
}
