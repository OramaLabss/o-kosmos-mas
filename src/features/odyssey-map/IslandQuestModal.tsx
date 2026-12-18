import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Gamepad2, HelpCircle, Volume2, X } from 'lucide-react';
import {
  BilingualLabel,
  MythBadge,
  MythButton,
  MythModal,
} from '../../components/ui/MythPrimitives';
import { ISLAND_QUESTS, type IslandQuestDef, type IslandQuestOption } from '../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playGreekAudio, stopGreekAudio } from '../../services/mythAudio';
import { showToast } from '../../store/useToastStore';
import { QuestCompletionView } from './QuestCompletionView';

interface IslandQuestModalProps {
  challengeLevel: CurriculumLevel | null;
  sessionKey: number;
  activeChild: ChildProfile;
  soundMuted: boolean;
  onCompleteLevel: (childId: string, levelId: string, stars: 1 | 2 | 3) => void;
  onNavigate: (url: string) => void;
  onClose: () => void;
}

export function IslandQuestModal({
  challengeLevel,
  sessionKey,
  activeChild,
  soundMuted,
  onCompleteLevel,
  onNavigate,
  onClose,
}: IslandQuestModalProps) {
  const activeQuest = challengeLevel ? ISLAND_QUESTS[challengeLevel.id] ?? null : null;
  const isOpen = Boolean(challengeLevel && activeQuest && activeQuest.steps.length > 0);

  const handleClose = () => {
    stopGreekAudio();
    onClose();
  };

  return (
    <MythModal
      open={isOpen}
      onClose={handleClose}
      ariaLabelledBy="challenge-modal-title"
      maxWidthClass="max-w-lg"
      panelClassName="p-5 sm:p-7"
    >
      {challengeLevel && activeQuest && activeQuest.steps.length > 0 ? (
        <IslandQuestSession
          key={`${challengeLevel.id}-${sessionKey}`}
          challengeLevel={challengeLevel}
          activeQuest={activeQuest}
          activeChild={activeChild}
          soundMuted={soundMuted}
          onCompleteLevel={onCompleteLevel}
          onNavigate={onNavigate}
          onClose={onClose}
        />
      ) : null}
    </MythModal>
  );
}

interface IslandQuestSessionProps {
  challengeLevel: CurriculumLevel;
  activeQuest: IslandQuestDef;
  activeChild: ChildProfile;
  soundMuted: boolean;
  onCompleteLevel: (childId: string, levelId: string, stars: 1 | 2 | 3) => void;
  onNavigate: (url: string) => void;
  onClose: () => void;
}

function IslandQuestSession({
  challengeLevel,
  activeQuest,
  activeChild,
  soundMuted,
  onCompleteLevel,
  onNavigate,
  onClose,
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

  // Auto-play the step's Neural Greek audio whenever a new step opens (unless muted)
  useEffect(() => {
    if (challengeCompleted || soundMuted || !currentStep) return;
    const timer = window.setTimeout(() => {
      playGreekAudio(currentStep.audioId);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [challengeLevel.id, stepIndex, challengeCompleted, soundMuted, currentStep]);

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

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <MythBadge tone="gold">
              {activeQuest.emoji} Επίπεδο {challengeLevel.levelIndex} • Level{' '}
              {challengeLevel.levelIndex}
            </MythBadge>
            <span className="text-xs font-extrabold text-aegean-navy-muted">
              {challengeLevel.islandNameEl} • {challengeLevel.islandName}
            </span>
          </div>
          <h2 id="challenge-modal-title" className="mt-2 text-2xl font-black text-aegean-navy">
            {challengeLevel.titleEl}
          </h2>
          <p className="text-xs font-extrabold text-aegean-cobalt">{challengeLevel.title}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            stopGreekAudio();
            onClose();
          }}
          aria-label="Close level quest"
          className="myth-tactile myth-btn-white flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!challengeCompleted ? (
        <div className="mt-4">
          {/* Step Progress Indicator + Animated Progress Bar */}
          <div className="mb-3">
            <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-aegean-navy">
              <span>
                Βήμα {stepIndex + 1}/{activeQuest.steps.length} • Step {stepIndex + 1} of{' '}
                {activeQuest.steps.length}
              </span>
              <span className="text-aegean-navy-muted">
                {mistakes === 0 ? '3 ★ Pace' : mistakes <= 2 ? '2 ★ Pace' : '1 ★ Pace'}
              </span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full border border-aegean-border bg-aegean-mist"
              role="progressbar"
              aria-valuenow={stepIndex + (stepSolved ? 1 : 0)}
              aria-valuemin={0}
              aria-valuemax={activeQuest.steps.length}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stepSolved ? 'bg-olive-green' : 'bg-olympus-gold'
                }`}
                style={{
                  width: `${Math.round(
                    ((stepIndex + (stepSolved ? 1 : 0.25)) / activeQuest.steps.length) * 100,
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* Question + Prominent Listen in Greek Button */}
          <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <MythButton
                variant="cobalt"
                size="portal"
                icon={<Volume2 className="h-5 w-5 shrink-0 stroke-[2.6]" />}
                onClick={() => playGreekAudio(currentStep.audioId)}
                className="flex-1 justify-center sm:flex-none"
              >
                Άκουσε • Listen in Greek
              </MythButton>
              <MythButton
                variant="white"
                size="sm"
                disabled={stepSolved}
                icon={<HelpCircle className="h-4 w-4 stroke-[2.5]" />}
                onClick={() => setShowHint((prev) => !prev)}
                className="min-h-[42px]"
              >
                Βοήθεια • Hint
              </MythButton>
            </div>

            <p className="text-[17px] font-black leading-snug text-aegean-navy">
              {currentStep.promptEl}
            </p>
            <p className="mt-1 text-[13px] font-bold leading-snug text-aegean-navy-muted">
              {currentStep.promptEn}
            </p>
          </div>

          {showHint && !stepSolved ? (
            <div
              role="status"
              className="mt-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream px-4 py-3"
            >
              <p className="text-sm font-black text-aegean-navy">🦉 {currentStep.hintEl}</p>
              <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                {currentStep.hintEn}
              </p>
            </div>
          ) : null}

          {/* 3 Tactile Answer Options */}
          <div className="mt-3.5 flex flex-col gap-2.5">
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
                  className={`w-full justify-start text-left ${isWrongTry ? 'opacity-65' : ''}`}
                >
                  <span className="flex items-center gap-3">
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {option.emoji}
                    </span>
                    <BilingualLabel
                      el={option.el}
                      en={option.en}
                      primary="el"
                      dark={!isWrongTry}
                      primaryClassName="text-[16.5px]"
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
              className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-olive-green bg-olive-tint px-4 py-3"
            >
              <div className="flex items-center gap-2 text-sm font-black text-aegean-navy">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-olive-green" />
                <span>Μπράβο! Υπέροχα! • Great job!</span>
              </div>
              <MythButton
                variant="olive"
                size="portal"
                icon={<ArrowRight className="h-4 w-4 stroke-[2.6]" />}
                onClick={handleAdvanceStep}
              >
                {stepIndex < activeQuest.steps.length - 1
                  ? 'Επόμενο Βήμα • Next'
                  : 'Δες Αστέρια • Finish'}
              </MythButton>
            </div>
          ) : wrongIndices.length > 0 ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream px-3.5 py-2 text-xs font-extrabold text-aegean-navy"
            >
              Καλή προσπάθεια! Πάτα «Άκουσε» και δοκίμασε ξανά • Good try! Listen &amp; try another.
            </div>
          ) : null}

          {/* Launch Full 5-Round Greek Mini-Game for this Island Theme */}
          <div className="mt-4 border-t-2 border-aegean-border/60 pt-3">
            <MythButton
              variant="gold"
              size="portal"
              icon={<Gamepad2 className="h-5 w-5" />}
              onClick={() => {
                stopGreekAudio();
                onClose();
                onNavigate(
                  `/kid/games?theme=${activeQuest.themeKey}&game=${activeQuest.recommendedMiniGame}&level=${challengeLevel.id}`,
                );
              }}
              className="w-full justify-center"
            >
              <BilingualLabel
                el="Παίξε Ολόκληρο Μίνι-Παιχνίδι"
                en="Play Full Greek Mini-Game Quest"
                primary="el"
                primaryClassName="text-[14.5px]"
                secondaryClassName="text-[11.5px] !text-aegean-navy/90"
              />
            </MythButton>
          </div>
        </div>
      ) : (
        <QuestCompletionView
          challengeLevel={challengeLevel}
          activeQuest={activeQuest}
          activeChild={activeChild}
          earnedStars={earnedStarsOnComplete}
          onPracticeMiniGames={(url) => {
            onClose();
            onNavigate(url);
          }}
          onOpenVillage={() => onNavigate('/kid/village')}
          onStayOnMap={onClose}
        />
      )}
    </>
  );
}
