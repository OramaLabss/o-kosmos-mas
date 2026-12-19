import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { CurriculumLevel } from '../../core/types';
import { playGreekAudio, stopGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import {
  TOTAL_POSSIBLE_STARS,
  getDefaultSelectedLevelId,
  getEarnedStarsTotal,
  getIslandQuest,
  resolveOdysseyLevels,
  type ResolvedLevelItem,
} from './archipelagoLayout';
import { ArchipelagoBackdrop } from './ArchipelagoSvgMap';
import { DesktopArchipelagoMap } from './DesktopArchipelagoMap';
import { IslandQuestScreen } from './IslandQuestScreen';
import { MobileIslandActionBar, MobileIslandClimb } from './MobileIslandClimb';
import { OdysseyHeaderBar } from './OdysseyHeaderBar';

export function OdysseyMapScreen() {
  const { levelId } = useParams<{ levelId?: string }>();
  const navigate = useNavigate();
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const completeLevel = usePlatformStore((s) => s.completeLevel);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopGreekAudio();
    };
  }, []);

  const resolvedLevels = useMemo(
    () => resolveOdysseyLevels(activeChild, classroom),
    [activeChild, classroom],
  );

  const defaultSelectedId = useMemo(
    () => getDefaultSelectedLevelId(resolvedLevels),
    [resolvedLevels],
  );

  const [manualSelection, setManualSelection] = useState<{
    levelId: string;
    defaultId: string;
  } | null>(null);

  const handleToggleMute = () => {
    if (!soundMuted) {
      stopGreekAudio();
    }
    toggleSoundMuted();
  };

  if (!activeChild) return null;

  // Dedicated full-page focused quest view when `/kid/map/:levelId` is active
  if (levelId) {
    const activeLevelItem = resolvedLevels.find((r) => r.level.id === levelId);
    const isLocked =
      !activeLevelItem ||
      activeLevelItem.state === 'teacher_locked' ||
      activeLevelItem.state === 'sequence_locked';

    if (!isLocked && activeLevelItem) {
      return (
        <IslandQuestScreen
          challengeLevel={activeLevelItem.level}
          activeChild={activeChild}
          soundMuted={soundMuted}
          onToggleSoundMuted={handleToggleMute}
          onCompleteLevel={completeLevel}
          onNavigate={(url) => navigate(url)}
          onExit={() => navigate('/kid/map')}
        />
      );
    }
  }

  const selectedLevelId =
    manualSelection && manualSelection.defaultId === defaultSelectedId
      ? manualSelection.levelId
      : defaultSelectedId;

  const isSchoolLinked = Boolean(activeChild.classroomId);
  const earnedStars = getEarnedStarsTotal(activeChild);
  const selectedItem =
    resolvedLevels.find((r) => r.level.id === selectedLevelId) ?? resolvedLevels[0];
  const selectedQuest = getIslandQuest(selectedItem?.level.id);
  const isSelectedLocked =
    selectedItem?.state === 'teacher_locked' || selectedItem?.state === 'sequence_locked';

  const hasLockedTerm3 = resolvedLevels.some(
    (r) =>
      r.level.termNumber === 3 &&
      (r.state === 'teacher_locked' || r.state === 'sequence_locked'),
  );

  const openChallenge = (level: CurriculumLevel) => {
    stopGreekAudio();
    navigate(`/kid/map/${level.id}`);
  };

  const handleNodeTap = (item: ResolvedLevelItem) => {
    if (item.state === 'teacher_locked') {
      playGreekAudio('ui_kleidomeno_daskala');
      showToast({
        message: 'Θα το ξεκλειδώσει η δασκάλα σου!',
        subMessage: `Unlocks in Term ${item.level.termNumber} • Teacher Controlled`,
        tone: 'cobalt',
      });
      return;
    }

    if (item.state === 'sequence_locked') {
      playGreekAudio('ui_kleidomeno_daskala');
      showToast({
        message: item.lockedReason?.el ?? 'Αυτό το νησί θα ανοίξει σύντομα!',
        subMessage: item.lockedReason?.en ?? 'This island will open soon!',
        tone: 'cobalt',
      });
      return;
    }

    setManualSelection({ levelId: item.level.id, defaultId: defaultSelectedId });
  };

  const handleNavigateHome = () => {
    stopGreekAudio();
    navigate('/kid/home');
  };

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-b from-[#78C7F0] via-[#4BAFE3] to-[#2B8CC8] pt-[env(safe-area-inset-top)] text-aegean-navy md:pb-[env(safe-area-inset-bottom)]">
      <ArchipelagoBackdrop />

      <OdysseyHeaderBar
        isSchoolLinked={isSchoolLinked}
        classroom={classroom}
        earnedStars={earnedStars}
        totalPossibleStars={TOTAL_POSSIBLE_STARS}
        soundMuted={soundMuted}
        onNavigateHome={handleNavigateHome}
        onToggleMute={handleToggleMute}
      />

      {/* Main Archipelago Content */}
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto flex min-h-full w-full max-w-[1344px] flex-col justify-between gap-3 px-3 pb-4 pt-2 sm:gap-4 sm:px-4 md:pb-8 md:pt-4">
          <DesktopArchipelagoMap
            resolvedLevels={resolvedLevels}
            selectedItem={selectedItem}
            selectedQuest={selectedQuest}
            activeChild={activeChild}
            isSchoolLinked={isSchoolLinked}
            isSelectedLocked={isSelectedLocked}
            hasLockedTerm3={hasLockedTerm3}
            onSelectNode={handleNodeTap}
            onOpenChallenge={openChallenge}
          />

          <MobileIslandClimb
            resolvedLevels={resolvedLevels}
            selectedLevelId={selectedItem?.level.id}
            activeChild={activeChild}
            isSchoolLinked={isSchoolLinked}
            onSelectNode={handleNodeTap}
          />
        </div>
      </main>

      {/* Mobile Pinned Bottom Action Card (Compact & Prominent Play Quest CTA) */}
      {selectedItem ? (
        <MobileIslandActionBar
          selectedItem={selectedItem}
          selectedQuest={selectedQuest}
          isSchoolLinked={isSchoolLinked}
          isSelectedLocked={isSelectedLocked}
          onOpenChallenge={openChallenge}
        />
      ) : null}
    </div>
  );
}
