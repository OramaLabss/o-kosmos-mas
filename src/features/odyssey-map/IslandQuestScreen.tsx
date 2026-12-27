import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle } from 'lucide-react';
import {
  BilingualLabel,
  MythButton,
  MythCard,
} from '../../components/ui/MythPrimitives';
import { ISLAND_QUESTS, type IslandQuestDef, type IslandQuestOption } from '../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playGreekAudio, stopGreekAudio } from '../../services/mythAudio';
import { showToast } from '../../store/useToastStore';
import { AudioPlayCircleButton } from '../child-hub/games/AudioPlayCircleButton';
import { FocusedGameShell } from '../child-hub/games/FocusedGameShell';
import { useAutoAdvanceCountdown } from '../child-hub/games/useAutoAdvanceCountdown';
import { QuestCompletionView } from './QuestCompletionView';

interface IslandQuestScreenProps {
  challengeLevel: CurriculumLevel;
  activeChild: ChildProfile;
  soundMuted: boolean;
  onToggleSoundMuted: () => void;
  onCompleteLevel: (childId: string, levelId: string, stars: 1 | 2 | 3) => void;
  onNavigate: (url: string) => void;
  onExit: () => void;
}

/**
 * Dedicated full-page focused Odyssey Island Quest screen.
 * Shares FocusedGameShell and AudioPlayCircleButton with Greek Mini-Games
 * so in-game gameplay is unified and distraction-free.
 */
export function IslandQuestScreen({
  challengeLevel,
  activeChild,
  soundMuted,
  onToggleSoundMuted,
  onCompleteLevel,
  onNavigate,
  onExit,
}: IslandQuestScreenProps) {
  const activeQuest = ISLAND_QUESTS[challengeLevel.id] ?? null;

  if (!activeQuest || activeQuest.steps.length === 0) {
    return null;
  }

  return (
    <FocusedGameShell
      titleEl={challengeLevel.titleEl}
      titleEn={challengeLevel.title}
      titleIcon={<span aria-hidden="true">{activeQuest.emoji}</span>}
      themeBadge={{ label: `Επ. ${challengeLevel.levelIndex} • Lvl ${challengeLevel.levelIndex}` }}
      starBalance={activeChild.starBalance}
      soundMuted={soundMuted}
      onToggleSoundMuted={onToggleSoundMuted}
      exitLabel="Επιστροφή στον Χάρτη • Back to Odyssey Map"
      onExit={() => {
        stopGreekAudio();
        onExit();
      }}
      maxWidthClass="max-w-[820px]"
    >
      <IslandQuestSession
        key={challengeLevel.id}
        challengeLevel={challengeLevel}
        activeQuest={activeQuest}
        activeChild={activeChild}
        soundMuted={soundMuted}
        onCompleteLevel={onCompleteLevel}
        onNavigate={onNavigate}
        onExit={onExit}
      />
    </FocusedGameShell>
  );
}

interface IslandQuestSessionProps {
  challengeLevel: CurriculumLevel;
  activeQuest: IslandQuestDef;
  activeChild: ChildProfile;
  soundMuted: boolean;
  onCompleteLevel: (childId: string, levelId: string, stars: 1 | 2 | 3) => void;
  onNavigate: (url: string) => void;
  onExit: () => void;
}

function IslandQuestSession({
  challengeLevel,
  activeQuest,
  activeChild,
  soundMuted,
  onCompleteLevel,
  onNavigate,
  onExit,
}: IslandQuestSessionProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [wrongIndices, setWrongIndices] = useState<number[]>([]);
  const [stepHadMistake, setStepHadMistake] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [stepSolved, setStepSolved] = useState(false);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [earnedStarsOnComplete, setEarnedStarsOnComplete] = useState<1 | 2 | 3>(3);

  const currentStep = activeQuest.steps[stepIndex];

  // Auto-play the step's Greek audio whenever a new step opens (unless muted)
  useEffect(() => {
    if (challengeCompleted || soundMuted || !currentStep) return;
    const timer = window.setTimeout(() => {
      playGreekAudio(currentStep.audioId);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [challengeLevel.id, stepIndex, challengeCompleted, soundMuted, currentStep]);

  const handleAdvanceStep = () => {
    if (stepIndex < activeQuest.steps.length - 1) {
      setStepIndex((prev) => prev + 1);
      setWrongIndices([]);
      setStepHadMistake(false);
      setShowHint(false);
      setStepSolved(false);
      return;
    }

    const earned: 1 | 2 | 3 = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    setEarnedStarsOnComplete(earned);
    setChallengeCompleted(true);
    playGreekAudio('ui_telos_paichnidiou');
    onCompleteLevel(activeChild.id, challengeLevel.id, earned);
    showToast({
      message: `Μπράβο! +${earned} ★`,
      subMessage: challengeLevel.rewardGiftLabel
        ? `${challengeLevel.title} • Gift Unlocked: ${challengeLevel.rewardGiftLabel}`
        : `${challengeLevel.title} • ${challengeLevel.islandName}`,
      tone: 'olive',
    });
  };

  const autoAdvanceSeconds = useAutoAdvanceCountdown(
    Boolean(currentStep) && stepSolved && !challengeCompleted,
    handleAdvanceStep,
    5,
  );

  if (!currentStep) return null;

  const handleAnswerSelect = (optionIdx: number, option: IslandQuestOption) => {
    if (stepSolved || challengeCompleted || wrongIndices.includes(optionIdx)) {
      return;
    }

    if (option.isCorrect) {
      setShowHint(false);
      setStepSolved(true);
      playGreekAudio('ui_bravo');
      trackChildLearningEvent({
        childId: activeChild.id,
        classroomId: activeChild.classroomId,
        eventType: 'island_step',
        targetId: currentStep.audioId,
        metadata: { levelId: challengeLevel.id, stepId: currentStep.id },
      });
    } else {
      setShowHint(true);
      setWrongIndices((prev) => [...prev, optionIdx]);
      if (!stepHadMistake) {
        setStepHadMistake(true);
        setMistakes((prev) => prev + 1);
      }
      playGreekAudio('ui_prospathise_xana');
    }
  };

  if (challengeCompleted) {
    return (
      <MythCard className="p-6 sm:p-8">
        <QuestCompletionView
          challengeLevel={challengeLevel}
          activeQuest={activeQuest}
          activeChild={activeChild}
          earnedStars={earnedStarsOnComplete}
          onPracticeMiniGames={(url) => onNavigate(url)}
          onOpenVillage={() => onNavigate('/kid/village')}
          onStayOnMap={onExit}
        />
      </MythCard>
    );
  }

  return (
    <MythCard className="p-4 sm:p-6">
      {/* Step Progress Dots + Pace + Hint */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center gap-1.5"
            aria-label={`Step ${stepIndex + 1} of ${activeQuest.steps.length}`}
          >
            {activeQuest.steps.map((step, idx) => {
              const isDone = idx < stepIndex || (idx === stepIndex && stepSolved);
              const isCurrent = idx === stepIndex && !stepSolved;
              return (
                <span
                  key={step.id}
                  className={`h-3 rounded-full transition-all sm:h-3.5 ${
                    isCurrent
                      ? 'w-7 bg-aegean-cobalt'
                      : isDone
                        ? 'w-3.5 border border-olympus-gold-border bg-olympus-gold'
                        : 'w-3.5 bg-aegean-border'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-[13px] font-black text-aegean-navy tabular-nums">
            Βήμα {stepIndex + 1}/{activeQuest.steps.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold text-aegean-navy-muted">
            {mistakes === 0 ? '3 ★ Pace' : mistakes <= 2 ? '2 ★ Pace' : '1 ★ Pace'}
          </span>
          <MythButton
            variant="white"
            size="sm"
            disabled={stepSolved}
            icon={<HelpCircle className="h-4 w-4 stroke-[2.5]" />}
            onClick={() => setShowHint((prev) => !prev)}
            className="min-h-[40px]"
          >
            Βοήθεια • Hint
          </MythButton>
        </div>
      </div>

      {/* Centered Yellow Circular Play Audio Primary Action + Question Prompt */}
      <div className="flex flex-col items-center rounded-2xl border-2 border-aegean-border bg-aegean-mist px-4 py-5 text-center sm:px-6 sm:py-6">
        <AudioPlayCircleButton
          audioId={currentStep.audioId}
          label="Άκουσε • Play Greek"
          ariaLabel="Play Greek question audio"
          disabled={stepSolved}
        />

        <p className="mt-4 text-[18px] font-black leading-snug text-aegean-navy sm:text-[21px]">
          {currentStep.promptEl}
        </p>
        <p className="mt-1 text-[13.5px] font-bold leading-snug text-aegean-navy-muted sm:text-[14.5px]">
          {currentStep.promptEn}
        </p>
      </div>

      {showHint && !stepSolved ? (
        <div
          role="status"
          className="mt-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream px-4 py-3 text-center"
        >
          <p className="text-sm font-black text-aegean-navy">🦉 {currentStep.hintEl}</p>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">{currentStep.hintEn}</p>
        </div>
      ) : null}

      {/* 3 Tactile Answer Options */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
        {currentStep.options.map((option, idx) => {
          const isWrongTry = wrongIndices.includes(idx);
          const isWinner = stepSolved && option.isCorrect;
          const isDisabled = isWrongTry || (stepSolved && !option.isCorrect);
          const buttonVariant = isWinner ? 'olive' : isWrongTry ? 'white' : 'cobalt';

          return (
            <MythButton
              key={`${currentStep.id}-${option.el}`}
              variant={buttonVariant}
              size="kid"
              disabled={isDisabled}
              onClick={() => handleAnswerSelect(idx, option)}
              className={`w-full justify-start text-left sm:min-h-[84px] sm:justify-center sm:text-center ${
                isWrongTry ? 'opacity-65' : ''
              }`}
            >
              <span className="flex items-center gap-3 sm:flex-col sm:gap-1.5">
                <span className="text-2xl leading-none sm:text-3xl" aria-hidden="true">
                  {option.emoji}
                </span>
                <BilingualLabel
                  el={option.el}
                  en={option.en}
                  primary="el"
                  dark={!isWrongTry}
                  className="sm:items-center"
                  primaryClassName="text-[16px]"
                  secondaryClassName="text-[12px]"
                />
              </span>
            </MythButton>
          );
        })}
      </div>

      {/* Instant Step Feedback & Advance Strip */}
      {stepSolved ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-olive-green bg-olive-tint px-4 py-3"
        >
          <div className="flex items-center gap-2 text-sm font-black text-aegean-navy">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-olive-green" />
            <span>Μπράβο! Υπέροχα! • Great job!</span>
          </div>
          <MythButton
            variant="olive"
            size="portal"
            className="tabular-nums"
            icon={<ArrowRight className="h-4 w-4 stroke-[2.6]" />}
            onClick={handleAdvanceStep}
          >
            {stepIndex < activeQuest.steps.length - 1
              ? 'Επόμενο Βήμα • Next'
              : 'Δες Αστέρια • Finish'}
            {autoAdvanceSeconds !== null && autoAdvanceSeconds > 0
              ? ` (${autoAdvanceSeconds}s)`
              : ''}
          </MythButton>
        </div>
      ) : wrongIndices.length > 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream px-3.5 py-2 text-center text-xs font-extrabold text-aegean-navy"
        >
          Καλή προσπάθεια! Πάτα το κίτρινο κουμπί για να ακούσεις ξανά • Good try! Tap play &amp; try another.
        </div>
      ) : null}
    </MythCard>
  );
}
