import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getGreekLetterById,
  getOrderedAlphabetCurriculum,
  type GreekLetterCurriculum,
} from '../../core/greekAlphabetCurriculum';
import { getDueNextAssignments, type DueAssignment } from '../../core/levelRelease';
import { usePlatformStore } from '../../store/usePlatformStore';
import { AlphabetOverviewGrid } from './AlphabetOverviewGrid';
import { AlphabetTopBar } from './AlphabetTopBar';
import { LetterHomeworkSession } from './LetterHomeworkSession';
import { useLetterAudio } from './useLetterAudio';

export function AlphabetHomeworkScreen() {
  const { letterId } = useParams<{ letterId?: string }>();
  const navigate = useNavigate();

  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);
  const completeLevel = usePlatformStore((s) => s.completeLevel);

  const audio = useLetterAudio();

  const activeChild = useMemo(
    () => children.find((c) => c.id === activeChildId) ?? children[0] ?? null,
    [children, activeChildId],
  );

  const completedLevelIds = useMemo(
    () => new Set(activeChild?.completedLevelIds ?? []),
    [activeChild?.completedLevelIds],
  );

  const isSchoolLinked = Boolean(activeChild?.classroomId && classroom);

  const orderedCurriculum = useMemo(
    () =>
      getOrderedAlphabetCurriculum({
        isSchoolLinked,
        releases: classroom?.releases,
      }),
    [isSchoolLinked, classroom?.releases],
  );

  const dueAssignments = useMemo<DueAssignment[]>(() => {
    if (!isSchoolLinked || !classroom) return [];
    return getDueNextAssignments({
      releases: classroom.releases,
      completedLevelIds,
      category: 'alphabet',
    });
  }, [isSchoolLinked, classroom, completedLevelIds]);

  const dueMap = useMemo(() => {
    const map = new Map<string, DueAssignment>();
    for (const item of dueAssignments) {
      map.set(item.level.id, item);
    }
    return map;
  }, [dueAssignments]);

  const activeLetter = useMemo(
    () => (letterId ? getGreekLetterById(letterId) ?? null : null),
    [letterId],
  );

  const pinnedDueLetters = useMemo(() => {
    if (isSchoolLinked) {
      const uncompletedLatest = dueAssignments.filter((a) => !a.isCompleted && a.isLatestRelease);
      if (uncompletedLatest.length > 0) return uncompletedLatest;
      const uncompletedAny = dueAssignments.filter((a) => !a.isCompleted);
      if (uncompletedAny.length > 0) return uncompletedAny.slice(0, 2);
      return dueAssignments.filter((a) => a.isLatestRelease).slice(0, 2);
    }
    return [];
  }, [isSchoolLinked, dueAssignments]);

  const nextFamilyLetter = useMemo(() => {
    const firstUncompleted = orderedCurriculum.find((l) => !completedLevelIds.has(l.id));
    return firstUncompleted ?? orderedCurriculum[0];
  }, [orderedCurriculum, completedLevelIds]);

  const nextDueLetterAfterCurrent = useMemo<GreekLetterCurriculum | null>(() => {
    if (!activeLetter) return null;
    if (isSchoolLinked) {
      const nextDue = dueAssignments.find(
        (a) => a.level.id !== activeLetter.id && !a.isCompleted,
      );
      return nextDue ? getGreekLetterById(nextDue.level.id) ?? null : null;
    }
    const currentIdx = orderedCurriculum.findIndex((l) => l.id === activeLetter.id);
    const nextSeq = orderedCurriculum.find(
      (l, idx) => idx > currentIdx && !completedLevelIds.has(l.id),
    );
    return nextSeq ?? null;
  }, [activeLetter, isSchoolLinked, dueAssignments, orderedCurriculum, completedLevelIds]);

  const handleToggleSound = () => {
    toggleSoundMuted();
    if (!soundMuted) {
      audio.stopAllAudio();
    }
  };

  const childName = activeChild?.displayName || 'Μικρέ Ήρωα';
  const starBalance = activeChild?.starBalance ?? 0;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#F4F9FF] to-[#FFFDF6]">
      {!activeLetter ? (
        <>
          <AlphabetTopBar
            activeLetter={null}
            soundMuted={soundMuted}
            starBalance={starBalance}
            onBack={() => {
              audio.stopAllAudio();
              navigate('/kid');
            }}
            onToggleSound={handleToggleSound}
          />
          <main className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
            <AlphabetOverviewGrid
              isSchoolLinked={isSchoolLinked}
              pinnedDueLetters={pinnedDueLetters}
              nextFamilyLetter={nextFamilyLetter}
              completedLevelIds={completedLevelIds}
              releases={classroom?.releases}
              dueMap={dueMap}
              onSelectLetter={(id) => navigate(`/kid/alphabet/${id}`)}
            />
          </main>
        </>
      ) : (
        <LetterHomeworkSession
          key={activeLetter.id}
          letter={activeLetter}
          childId={activeChild?.id}
          classroomId={activeChild?.classroomId ?? undefined}
          childName={childName}
          starBalance={starBalance}
          soundMuted={soundMuted}
          nextDueLetter={nextDueLetterAfterCurrent}
          audio={audio}
          onCompleteLevel={completeLevel}
          onToggleSound={handleToggleSound}
          onNavigateLetter={(id) => navigate(`/kid/alphabet/${id}`)}
          onNavigateHub={() => navigate('/kid/alphabet')}
        />
      )}
    </div>
  );
}
