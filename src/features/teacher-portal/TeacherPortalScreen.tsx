import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { FirstClassroomSetupView } from './FirstClassroomSetupView';
import { SchoolBrandingModal } from './SchoolBrandingModal';
import { TeacherOnboardingView } from './TeacherOnboardingView';
import { TeacherWorkspace } from './TeacherWorkspace';
import { copyTextToClipboard } from './teacherPortalUtils';

export function TeacherPortalScreen() {
  const navigate = useNavigate();
  const school = usePlatformStore((s) => s.school);
  const classroom = usePlatformStore((s) => s.classroom);
  const signOutAndReset = usePlatformStore((s) => s.signOutAndReset);

  const [signingOut, setSigningOut] = useState(false);
  const [copiedSchoolCode, setCopiedSchoolCode] = useState(false);
  const [showSchoolBrandingModal, setShowSchoolBrandingModal] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.surface = 'teacher';
    return () => {
      delete document.documentElement.dataset.surface;
    };
  }, []);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAndReset();
      navigate('/welcome', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const handleCopySchoolJoinCode = async () => {
    if (!school) return;
    await copyTextToClipboard(school.teacherJoinCode);
    setCopiedSchoolCode(true);
    showToast({
      message: `Copied ${school.teacherJoinCode}!`,
      subMessage: `Share this join code with colleagues at ${school.name}.`,
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedSchoolCode(false), 2200);
  };

  const handleOpenBrandingModal = () => {
    if (!school || school.role !== 'school_admin') return;
    setShowSchoolBrandingModal(true);
  };

  if (!school) {
    return (
      <TeacherOnboardingView signingOut={signingOut} onSignOut={() => void handleSignOut()} />
    );
  }

  if (!classroom) {
    return (
      <>
        <FirstClassroomSetupView
          school={school}
          copiedSchoolCode={copiedSchoolCode}
          signingOut={signingOut}
          onCopySchoolJoinCode={() => void handleCopySchoolJoinCode()}
          onOpenBrandingModal={handleOpenBrandingModal}
          onSignOut={() => void handleSignOut()}
        />
        <SchoolBrandingModal
          open={showSchoolBrandingModal}
          school={school}
          onClose={() => setShowSchoolBrandingModal(false)}
        />
      </>
    );
  }

  return (
    <>
      <TeacherWorkspace
        school={school}
        classroom={classroom}
        copiedSchoolCode={copiedSchoolCode}
        signingOut={signingOut}
        onCopySchoolJoinCode={() => void handleCopySchoolJoinCode()}
        onOpenBrandingModal={handleOpenBrandingModal}
        onSignOut={() => void handleSignOut()}
      />
      <SchoolBrandingModal
        open={showSchoolBrandingModal}
        school={school}
        onClose={() => setShowSchoolBrandingModal(false)}
      />
    </>
  );
}
