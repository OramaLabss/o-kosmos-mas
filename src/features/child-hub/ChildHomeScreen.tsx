import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { KidBottomNav } from '../../components/navigation/KidBottomNav';
import type { DueAssignment } from '../../core/levelRelease';
import { usePlatformStore } from '../../store/usePlatformStore';
import { ChildActivityGrid } from './home/ChildActivityGrid';
import { ChildHomeBackdrop } from './home/ChildHomeBackdrop';
import { ChildTopBar } from './home/ChildTopBar';
import { DueHomeworkStrip } from './home/DueHomeworkStrip';
import { HeroWelcomeBanner } from './home/HeroWelcomeBanner';
import { WeeklyQuestBanner } from './home/WeeklyQuestBanner';
import { computeChildHomeProgress } from './home/childHomeProgress';

export function ChildHomeScreen() {
  const navigate = useNavigate();
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const weeklyQuests = usePlatformStore((s) => s.weeklyQuests);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];
  const classroomReleases = classroom?.releases;

  const { currentLevel, hasUnplayedUnlockedLevel } = useMemo(
    () => computeChildHomeProgress(activeChild, classroomReleases),
    [activeChild, classroomReleases],
  );

  if (!activeChild) {
    return null;
  }

  const handleOpenDueAssignment = (item: DueAssignment) => {
    if (item.category === 'middle_school') {
      navigate(`/kid/middle-school/${item.level.id}`);
    } else if (item.category === 'gcse') {
      navigate(`/kid/gcse/${item.level.id}`);
    } else if (item.category === 'alphabet') {
      navigate(`/kid/alphabet/${item.level.id}`);
    } else if (item.category === 'odyssey') {
      navigate('/kid/map');
    } else {
      navigate('/kid/games');
    }
  };

  const hasVillageGifts = activeChild.unlockedGifts.length > 0;
  const activeWeeklyQuest =
    activeChild.classroomId && weeklyQuests.length > 0 ? weeklyQuests[0] : null;

  const handlePlayWeeklyQuest = () => {
    if (!activeWeeklyQuest) return;
    if (activeWeeklyQuest.questType === 'story') {
      navigate('/kid/stories');
    } else if (activeWeeklyQuest.questType === 'mini_game') {
      navigate(`/kid/games?game=${activeWeeklyQuest.targetId}`);
    } else {
      navigate('/kid/map');
    }
  };

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#1F7BE0] via-[#409DF2] to-[#9AD7FF]">
      <ChildHomeBackdrop />

      <ChildTopBar
        activeChild={activeChild}
        classroom={classroom}
        currentLevel={currentLevel}
        soundMuted={soundMuted}
        onSwitchProfile={() => navigate('/profiles')}
        onToggleSoundMuted={toggleSoundMuted}
      />

      {/* Scrollable Middle Content */}
      <main className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto overscroll-y-contain px-2.5 py-1 sm:px-6 sm:py-3">
        <div className="mx-auto flex min-h-full w-full max-w-[1140px] flex-col justify-start gap-2 sm:justify-center sm:gap-3.5 [@media(max-height:700px)]:gap-1.5">
          <HeroWelcomeBanner
            childName={activeChild.displayName}
            onOpenAlphabet={() => navigate('/kid/alphabet')}
          />

          <DueHomeworkStrip
            classroomId={activeChild.classroomId ?? undefined}
            completedLevelIds={activeChild.completedLevelIds}
            releases={classroomReleases}
            onOpenAssignment={handleOpenDueAssignment}
            onReplayLetters={() => navigate('/kid/alphabet')}
          />

          {activeWeeklyQuest ? (
            <WeeklyQuestBanner
              quest={activeWeeklyQuest}
              schoolName={classroom?.schoolName}
              onPlayQuest={handlePlayWeeklyQuest}
            />
          ) : null}

          <ChildActivityGrid
            currentLevel={currentLevel}
            hasUnplayedUnlockedLevel={hasUnplayedUnlockedLevel}
            hasVillageGifts={hasVillageGifts}
            onNavigate={(path) => navigate(path)}
          />
        </div>
      </main>

      <KidBottomNav />
    </div>
  );
}
