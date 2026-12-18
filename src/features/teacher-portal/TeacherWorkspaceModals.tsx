import { PrintableInviteSheetModal } from '../../components/ui/PrintableInviteSheetModal';
import type {
  Classroom,
  ClassroomStudentSummary,
  SchoolSummary,
} from '../../core/types';
import { CreateClassModal } from './CreateClassModal';
import { LaurelAwardModal } from './LaurelAwardModal';
import { QuickStoryModal } from './QuickStoryModal';
import type { QrFlyerTarget } from './teacherPortalUtils';

interface TeacherWorkspaceModalsProps {
  school: SchoolSummary;
  classroom: Classroom;
  shareableClassUrl: string;
  showNewClassModal: boolean;
  awardStudent: ClassroomStudentSummary | null;
  showStoryModal: boolean;
  qrFlyerTarget: QrFlyerTarget | null;
  onCloseNewClassModal: () => void;
  onCloseAwardModal: () => void;
  onCloseStoryModal: () => void;
  onCloseQrFlyer: () => void;
}

export function TeacherWorkspaceModals({
  school,
  classroom,
  shareableClassUrl,
  showNewClassModal,
  awardStudent,
  showStoryModal,
  qrFlyerTarget,
  onCloseNewClassModal,
  onCloseAwardModal,
  onCloseStoryModal,
  onCloseQrFlyer,
}: TeacherWorkspaceModalsProps) {
  return (
    <>
      <CreateClassModal open={showNewClassModal} school={school} onClose={onCloseNewClassModal} />

      <LaurelAwardModal student={awardStudent} onClose={onCloseAwardModal} />

      <QuickStoryModal
        open={showStoryModal}
        connectedFamilies={classroom.connectedFamilies}
        onClose={onCloseStoryModal}
      />

      <PrintableInviteSheetModal
        open={Boolean(qrFlyerTarget)}
        onClose={onCloseQrFlyer}
        schoolName={school.name}
        schoolLogoUrl={school.logoUrl}
        className={classroom.className}
        teacherDisplayName={classroom.teacherDisplayName}
        inviteCode={qrFlyerTarget?.inviteCode ?? classroom.classCode}
        inviteUrl={qrFlyerTarget?.inviteUrl ?? shareableClassUrl}
        childHintName={qrFlyerTarget?.childHintName ?? null}
      />
    </>
  );
}
