import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { ParentGateModal } from '../../components/ui/MythPrimitives';
import { getChildHomePath } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { AddChildProfileCard, ChildProfileCard } from './ChildProfileCard';
import { FirstExplorerSetupCard } from './FirstExplorerSetupCard';
import { ProfileSwitchBackdrop } from './ProfileSwitchBackdrop';
import { ProfileSwitchFooter } from './ProfileSwitchFooter';
import { ProfileSwitchHeader } from './ProfileSwitchHeader';

type GateTarget = 'parent' | 'add-child' | null;

export function ProfileSwitchScreen() {
  const navigate = useNavigate();
  const children = usePlatformStore((s) => s.children);
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);
  const classroom = usePlatformStore((s) => s.classroom);
  const hasLinkedSchool = Boolean(classroom && children.some((c) => Boolean(c.classroomId)));
  const selectChild = usePlatformStore((s) => s.selectChild);
  const unlockParentGate = usePlatformStore((s) => s.unlockParentGate);
  const signOutAndReset = usePlatformStore((s) => s.signOutAndReset);

  const [gateTarget, setGateTarget] = useState<GateTarget>(null);
  const [signingOut, setSigningOut] = useState(false);

  const handleSelectChild = (childId: string) => {
    selectChild(childId);
    const chosen = children.find((c) => c.id === childId) ?? null;
    navigate(getChildHomePath(chosen, classroom));
  };

  const handleGateSuccess = () => {
    const target = gateTarget;
    setGateTarget(null);
    unlockParentGate();
    if (target === 'add-child') {
      navigate('/parent?tab=children');
    } else {
      navigate('/parent');
    }
  };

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

  const linkedSchool = hasLinkedSchool && classroom ? classroom : null;
  const schoolLabel = classroom?.className ?? classroom?.schoolName ?? 'School Classroom';

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-[#E8F4FD] via-[#F2F9FF] to-[#D6ECFC]">
      <ProfileSwitchBackdrop />

      <ProfileSwitchHeader
        hasChildren={children.length > 0}
        isPlatformAdmin={isPlatformAdmin}
        linkedSchool={linkedSchool}
        signingOut={signingOut}
        onAdminClick={() => navigate('/admin')}
        onSignOut={() => void handleSignOut()}
      />

      {/* Scrollable Middle Content */}
      <main className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto px-4 py-4 sm:px-8">
        <div className="mx-auto flex min-h-full w-full max-w-[980px] flex-col items-center justify-center">
          {children.length === 0 ? (
            <FirstExplorerSetupCard />
          ) : (
            <section
              aria-label="Explorer profiles"
              className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {children.map((child) => (
                <ChildProfileCard
                  key={child.id}
                  child={child}
                  schoolLabel={schoolLabel}
                  onSelect={handleSelectChild}
                />
              ))}

              <AddChildProfileCard onClick={() => setGateTarget('add-child')} />
            </section>
          )}
          <LegalFooter className="mt-8 w-full" />
        </div>
      </main>

      <ProfileSwitchFooter onParentCornerClick={() => setGateTarget('parent')} />

      <ParentGateModal
        open={gateTarget !== null}
        title={gateTarget === 'add-child' ? 'Add Child • Parent Gate' : 'Parent Corner Gate'}
        onSuccess={handleGateSuccess}
        onClose={() => setGateTarget(null)}
      />
    </div>
  );
}
