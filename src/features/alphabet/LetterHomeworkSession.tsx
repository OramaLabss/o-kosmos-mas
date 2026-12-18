import { useCallback, useEffect, useRef, useState } from 'react';
import type { GreekLetterCurriculum } from '../../core/greekAlphabetCurriculum';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playTactileSfx } from '../../services/mythAudio';
import type { HomeworkStage } from './alphabetHelpers';
import { AlphabetTopBar } from './AlphabetTopBar';
import { LetterCompletionCard } from './LetterCompletionCard';
import { LetterPhonicsStep } from './LetterPhonicsStep';
import { LetterSpotAndMatchStep } from './LetterSpotAndMatchStep';
import { LetterTracingStep } from './LetterTracingStep';
import { LetterWordHuntStep } from './LetterWordHuntStep';
import type { LetterAudioControls } from './useLetterAudio';

interface LetterHomeworkSessionProps {
  letter: GreekLetterCurriculum;
  childId: string | undefined;
  classroomId: string | undefined;
  childName: string;
  starBalance: number;
  soundMuted: boolean;
  nextDueLetter: GreekLetterCurriculum | null;
  audio: LetterAudioControls;
  onCompleteLevel: (childId: string, levelId: string, stars: number) => void;
  onToggleSound: () => void;
  onNavigateLetter: (letterId: string) => void;
  onNavigateHub: () => void;
}

export function LetterHomeworkSession({
  letter,
  childId,
  classroomId,
  childName,
  starBalance,
  soundMuted,
  nextDueLetter,
  audio,
  onCompleteLevel,
  onToggleSound,
  onNavigateLetter,
  onNavigateHub,
}: LetterHomeworkSessionProps) {
  const [stage, setStage] = useState<HomeworkStage>(1);
  const [guidedReps, setGuidedReps] = useState(0);
  const [freehandReps, setFreehandReps] = useState(0);
  const completionRecordedRef = useRef(false);

  const { playLetterAudio, playWordAudio, stopAllAudio } = audio;

  useEffect(() => {
    playLetterAudio(letter.audioPath);
  }, [letter.audioPath, playLetterAudio]);

  const finishLetterHomework = useCallback(() => {
    if (!completionRecordedRef.current) {
      completionRecordedRef.current = true;
      if (childId) {
        onCompleteLevel(childId, letter.id, 3);
      }
      trackChildLearningEvent({
        childId,
        classroomId,
        eventType: 'island_step',
        targetId: letter.id,
        metadata: { stage: 'alphabet_complete' },
      });
    }
    playTactileSfx('sparkle');
    playLetterAudio(letter.audioPath);
    setStage('complete');
  }, [childId, classroomId, letter.audioPath, letter.id, onCompleteLevel, playLetterAudio]);

  return (
    <>
      <AlphabetTopBar
        activeLetter={letter}
        stage={stage}
        soundMuted={soundMuted}
        starBalance={starBalance}
        onBack={() => {
          stopAllAudio();
          onNavigateHub();
        }}
        onToggleSound={onToggleSound}
      />

      <main className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
        {stage === 1 ? (
          <LetterPhonicsStep
            letter={letter}
            onPlayLetterAudio={playLetterAudio}
            onPlayWordAudio={playWordAudio}
            onNext={() => setStage(2)}
          />
        ) : stage === 2 ? (
          <LetterTracingStep
            letter={letter}
            mode="guided"
            completedReps={guidedReps}
            onRepPassed={() => setGuidedReps((prev) => Math.min(3, prev + 1))}
            onPlayLetterAudio={playLetterAudio}
            onNext={() => setStage(3)}
          />
        ) : stage === 3 ? (
          <LetterTracingStep
            letter={letter}
            mode="freehand"
            completedReps={freehandReps}
            onRepPassed={() => setFreehandReps((prev) => Math.min(3, prev + 1))}
            onPlayLetterAudio={playLetterAudio}
            onNext={() => setStage(4)}
          />
        ) : stage === 4 ? (
          <LetterWordHuntStep
            letter={letter}
            onPlayWordAudio={playWordAudio}
            onComplete={() => setStage(5)}
          />
        ) : stage === 5 ? (
          <LetterSpotAndMatchStep letter={letter} onComplete={finishLetterHomework} />
        ) : (
          <LetterCompletionCard
            letter={letter}
            childName={childName}
            nextLetter={nextDueLetter}
            onPlayNext={onNavigateLetter}
            onBackToHub={onNavigateHub}
          />
        )}
      </main>
    </>
  );
}
