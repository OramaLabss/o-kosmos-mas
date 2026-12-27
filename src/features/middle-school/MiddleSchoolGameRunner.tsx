import { useCallback, useMemo, useRef, useState } from 'react';
import { BookOpen, MessageCircle, Puzzle } from 'lucide-react';
import {
  getArticleItemsForLevel,
  getDialogueItemsForLevel,
  getMiddleSchoolGameKind,
  getSentenceItemsForLevel,
  type MsArticleItem,
  type MsDialogueItem,
  type MsSentenceItem,
} from '../../core/middleSchoolCurriculum';
import type { ChildProfile, CurriculumLevel } from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playTactileSfx } from '../../services/mythAudio';
import { ArticlesGameModule } from './ArticlesGameModule';
import { DialogueGameModule } from './DialogueGameModule';
import { MiddleSchoolCompletionCard } from './MiddleSchoolCompletionCard';
import { calculateStars } from './middleSchoolHelpers';
import { SentencesGameModule } from './SentencesGameModule';

interface MiddleSchoolGameRunnerProps {
  activeLevel: CurriculumLevel;
  activeChild: ChildProfile | null;
  nextDueLevelAfterCurrent: CurriculumLevel | null;
  onCompleteLevel: (childId: string, levelId: string, stars: number) => void;
  onNavigate: (path: string) => void;
}

export function MiddleSchoolGameRunner({
  activeLevel,
  activeChild,
  nextDueLevelAfterCurrent,
  onCompleteLevel,
  onNavigate,
}: MiddleSchoolGameRunnerProps) {
  const activeGameKind = useMemo(
    () => getMiddleSchoolGameKind(activeLevel.id),
    [activeLevel.id],
  );

  const articleItems = useMemo<MsArticleItem[]>(
    () => (activeGameKind === 'articles' ? getArticleItemsForLevel(activeLevel.id) : []),
    [activeLevel.id, activeGameKind],
  );

  const sentenceItems = useMemo<MsSentenceItem[]>(
    () => (activeGameKind === 'sentences' ? getSentenceItemsForLevel(activeLevel.id) : []),
    [activeLevel.id, activeGameKind],
  );

  const dialogueItems = useMemo<MsDialogueItem[]>(
    () => (activeGameKind === 'dialogue' ? getDialogueItemsForLevel(activeLevel.id) : []),
    [activeLevel.id, activeGameKind],
  );

  const [sessionKey, setSessionKey] = useState(0);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [correctFirstTry, setCorrectFirstTry] = useState(0);
  const [hadWrongOnCurrent, setHadWrongOnCurrent] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [earnedStars, setEarnedStars] = useState(3);
  const completionRecordedRef = useRef(false);
  const correctFirstTryRef = useRef(0);
  const scoredCurrentRef = useRef(false);

  const totalQuestions =
    activeGameKind === 'articles'
      ? articleItems.length
      : activeGameKind === 'sentences'
        ? sentenceItems.length
        : activeGameKind === 'dialogue'
          ? dialogueItems.length
          : 0;

  const currentArticleItem = articleItems[questionIdx] ?? null;
  const currentSentenceItem = sentenceItems[questionIdx] ?? null;
  const currentDialogueItem = dialogueItems[questionIdx] ?? null;

  const handleReplay = useCallback(() => {
    setSessionKey((k) => k + 1);
    setQuestionIdx(0);
    setCorrectFirstTry(0);
    setHadWrongOnCurrent(false);
    setIsComplete(false);
    setEarnedStars(3);
    completionRecordedRef.current = false;
    correctFirstTryRef.current = 0;
    scoredCurrentRef.current = false;
  }, []);

  const finishModule = useCallback(
    (finalCorrectFirstTry: number) => {
      if (!activeGameKind) return;
      const stars = calculateStars(finalCorrectFirstTry, totalQuestions);
      setEarnedStars(stars);

      if (!completionRecordedRef.current) {
        completionRecordedRef.current = true;
        if (activeChild) {
          onCompleteLevel(activeChild.id, activeLevel.id, stars);
        }
        trackChildLearningEvent({
          childId: activeChild?.id,
          classroomId: activeChild?.classroomId,
          eventType: 'mini_game_round',
          targetId: activeLevel.id,
          metadata: {
            category: 'middle_school',
            gameKind: activeGameKind,
            stars,
            correctFirstTry: finalCorrectFirstTry,
            totalQuestions,
          },
        });
      }

      playTactileSfx('sparkle');
      setIsComplete(true);
    },
    [activeLevel.id, activeGameKind, totalQuestions, activeChild, onCompleteLevel],
  );

  const handleCorrectAnswer = useCallback(() => {
    if (!hadWrongOnCurrent && !scoredCurrentRef.current) {
      scoredCurrentRef.current = true;
      correctFirstTryRef.current += 1;
      setCorrectFirstTry(correctFirstTryRef.current);
    } else {
      scoredCurrentRef.current = true;
    }
  }, [hadWrongOnCurrent]);

  const handleWrongAnswer = useCallback(() => {
    setHadWrongOnCurrent(true);
  }, []);

  const handleAdvance = useCallback(() => {
    if (questionIdx + 1 >= totalQuestions) {
      finishModule(correctFirstTryRef.current);
    } else {
      scoredCurrentRef.current = false;
      setQuestionIdx((i) => i + 1);
      setHadWrongOnCurrent(false);
    }
  }, [questionIdx, totalQuestions, finishModule]);

  if (!activeGameKind || totalQuestions === 0) {
    return (
      <section className="myth-panel-static mx-auto mt-6 flex w-full max-w-md flex-col items-center gap-3 rounded-[24px] bg-white p-6 text-center">
        <p className="text-[15px] font-black text-aegean-navy">
          Δεν βρέθηκαν δραστηριότητες για αυτή την ενότητα.
        </p>
        <p className="text-[13px] font-semibold text-aegean-navy-muted">
          No activities are available for this module yet.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/kid/middle-school')}
          className="text-[13px] font-extrabold text-aegean-cobalt underline-offset-4 hover:underline"
        >
          Back to Middle School Hub
        </button>
      </section>
    );
  }

  if (isComplete) {
    return (
      <MiddleSchoolCompletionCard
        childDisplayName={activeChild?.displayName}
        activeLevel={activeLevel}
        earnedStars={earnedStars}
        correctFirstTry={correctFirstTry}
        totalQuestions={totalQuestions}
        nextDueLevelAfterCurrent={nextDueLevelAfterCurrent}
        onReplay={handleReplay}
        onNavigate={onNavigate}
      />
    );
  }

  const isLastQuestion = questionIdx + 1 >= totalQuestions;

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {/* Progress Bar Row */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-aegean-border/70 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] font-black text-aegean-navy">
          {activeGameKind === 'articles' && <BookOpen className="h-4 w-4 text-sky-600" />}
          {activeGameKind === 'sentences' && <Puzzle className="h-4 w-4 text-amber-600" />}
          {activeGameKind === 'dialogue' && (
            <MessageCircle className="h-4 w-4 text-emerald-600" />
          )}
          <span>
            {questionIdx + 1}/{totalQuestions}
          </span>
        </div>

        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-aegean-cobalt to-sky-400 transition-all duration-300"
            style={{
              width: `${Math.round(((questionIdx + 1) / Math.max(1, totalQuestions)) * 100)}%`,
            }}
          />
        </div>

        <span className="text-[12px] font-extrabold text-emerald-700">
          ★ {correctFirstTry}
        </span>
      </div>

      {activeGameKind === 'articles' && currentArticleItem && (
        <ArticlesGameModule
          key={`articles-${sessionKey}`}
          item={currentArticleItem}
          isLastQuestion={isLastQuestion}
          onCorrectAnswer={handleCorrectAnswer}
          onWrongAnswer={handleWrongAnswer}
          onAdvance={handleAdvance}
        />
      )}

      {activeGameKind === 'sentences' && currentSentenceItem && (
        <SentencesGameModule
          key={`${sessionKey}-${currentSentenceItem.id}`}
          item={currentSentenceItem}
          isLastQuestion={isLastQuestion}
          onCorrectAnswer={handleCorrectAnswer}
          onWrongAnswer={handleWrongAnswer}
          onAdvance={handleAdvance}
        />
      )}

      {activeGameKind === 'dialogue' && currentDialogueItem && (
        <DialogueGameModule
          key={`${sessionKey}-${currentDialogueItem.id}`}
          item={currentDialogueItem}
          isLastQuestion={isLastQuestion}
          onCorrectAnswer={handleCorrectAnswer}
          onWrongAnswer={handleWrongAnswer}
          onAdvance={handleAdvance}
        />
      )}
    </section>
  );
}
