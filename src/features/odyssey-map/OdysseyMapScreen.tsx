import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Gamepad2,
  Gift,
  HelpCircle,
  Lock,
  Play,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BilingualLabel,
  GreekWordChip,
  MythAvatar,
  MythBadge,
  MythButton,
  MythModal,
} from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import { type GreekAudioId } from '../../core/greekAudioCatalog';
import { ISLAND_QUESTS, type IslandQuestOption } from '../../core/islandQuests';
import { CURRICULUM_LEVELS, resolveLevelState } from '../../core/levelRelease';
import type { CurriculumLevel, LevelAvailability } from '../../core/types';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
import { playGreekAudio, stopGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

const AEGEAN_SCENERY_WORDS: GreekAudioId[] = [
  'word_karavi',
  'word_delfini',
  'word_thalassa',
  'word_ilios',
  'word_elia',
];

interface ArchipelagoNodePos {
  leftPct: number;
  topPx: number;
}

const ARCHIPELAGO_NODE_LAYOUT: Record<string, ArchipelagoNodePos> = {
  'level-1': { leftPct: 9, topPx: 168 },
  'level-2': { leftPct: 25, topPx: 178 },
  'level-3': { leftPct: 19, topPx: 422 },
  'level-4': { leftPct: 36, topPx: 428 },
  'level-5': { leftPct: 53, topPx: 356 },
  'level-6': { leftPct: 69, topPx: 426 },
  'level-7': { leftPct: 77, topPx: 150 },
  'level-8': { leftPct: 92, topPx: 372 },
};

const STEPPING_STONES: Array<{ x: number; y: number; rot: number; w: number; h: number }> = [
  // Trail 1 -> 2 (Olive hills)
  { x: 158, y: 248, rot: -10, w: 30, h: 18 },
  { x: 205, y: 240, rot: 8, w: 32, h: 18 },
  { x: 252, y: 252, rot: 14, w: 30, h: 18 },
  // Trail 2 -> 3 (Cove descent)
  { x: 312, y: 315, rot: 25, w: 30, h: 18 },
  { x: 292, y: 368, rot: -20, w: 32, h: 18 },
  { x: 255, y: 425, rot: -14, w: 30, h: 18 },
  // Trail 3 -> 4 (Harbor channel)
  { x: 282, y: 502, rot: 12, w: 32, h: 19 },
  { x: 334, y: 516, rot: 4, w: 34, h: 19 },
  { x: 384, y: 512, rot: -6, w: 32, h: 19 },
  // Trail 4 -> 5 (Bridge to Pattern Island)
  { x: 486, y: 492, rot: -16, w: 32, h: 19 },
  { x: 534, y: 468, rot: -18, w: 34, h: 19 },
  { x: 582, y: 446, rot: -12, w: 32, h: 19 },
  // Trail 5 -> 6 (Pattern Island to Delphi Bay)
  { x: 690, y: 454, rot: 18, w: 32, h: 19 },
  { x: 738, y: 484, rot: 20, w: 34, h: 19 },
  { x: 784, y: 506, rot: 10, w: 32, h: 19 },
  // Trail 6 -> 7 (Ascent to Mount Olympus)
  { x: 868, y: 458, rot: -28, w: 30, h: 18 },
  { x: 888, y: 396, rot: -12, w: 30, h: 18 },
  { x: 904, y: 332, rot: 8, w: 30, h: 18 },
  // Trail 7 -> 8 (Olympus ridge to Ithaca)
  { x: 988, y: 278, rot: 26, w: 30, h: 18 },
  { x: 1034, y: 332, rot: 32, w: 30, h: 18 },
  { x: 1072, y: 392, rot: 22, w: 30, h: 18 },
];

function formatScheduledDate(iso: string | null): string {
  if (!iso) return 'Upcoming';
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(iso));
  } catch {
    return 'Upcoming';
  }
}

interface LockedMessage {
  el: string;
  en: string;
}

interface ResolvedLevelItem {
  level: CurriculumLevel;
  state: LevelAvailability;
  starsEarned: number;
  lockedReason: LockedMessage | null;
}

export function OdysseyMapScreen() {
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

  const resolvedLevels = useMemo<ResolvedLevelItem[]>(() => {
    if (!activeChild) return [];
    const completedSet = new Set(activeChild.completedLevelIds);

    return CURRICULUM_LEVELS.map((level, idx) => {
      const prevLevelId = idx > 0 ? CURRICULUM_LEVELS[idx - 1].id : undefined;
      const classRelease = classroom?.releases[level.id];
      const teacherLabel = classroom?.teacherDisplayName || 'your teacher';
      const state = resolveLevelState({
        classroomId: activeChild.classroomId,
        level,
        completedLevelIds: completedSet,
        prevLevelId,
        classRelease,
      });

      let lockedReason: LockedMessage | null = null;
      if (state === 'teacher_locked') {
        if (classRelease?.status === 'scheduled' && classRelease.releaseAt) {
          lockedReason = {
            el: 'Θα το ξεκλειδώσει η δασκάλα σου!',
            en: `Unlocks with ${teacherLabel} • ${formatScheduledDate(classRelease.releaseAt)}`,
          };
        } else {
          lockedReason = {
            el: 'Θα το ξεκλειδώσει η δασκάλα σου!',
            en: `Unlocks with ${teacherLabel} • Term ${level.termNumber}`,
          };
        }
      } else if (state === 'sequence_locked') {
        lockedReason = {
          el: `Ολοκλήρωσε πρώτα το Επίπεδο ${level.levelIndex - 1}!`,
          en: `Complete Level ${level.levelIndex - 1} first to unlock ${level.islandName}!`,
        };
      }

      return {
        level,
        state,
        starsEarned: activeChild.levelStars[level.id] ?? 0,
        lockedReason,
      };
    });
  }, [activeChild, classroom]);

  const defaultSelectedId = useMemo(() => {
    const current = resolvedLevels.find((r) => r.state === 'current');
    if (current) return current.level.id;
    const unlocked = resolvedLevels.find((r) => r.state === 'unlocked');
    if (unlocked) return unlocked.level.id;
    const lastCompleted = [...resolvedLevels].reverse().find((r) => r.state === 'completed');
    return lastCompleted?.level.id ?? CURRICULUM_LEVELS[0].id;
  }, [resolvedLevels]);

  const [selectedLevelId, setSelectedLevelId] = useState<string>(defaultSelectedId);
  const [challengeLevel, setChallengeLevel] = useState<CurriculumLevel | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [wrongIndices, setWrongIndices] = useState<number[]>([]);
  const [stepHadMistake, setStepHadMistake] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [stepSolved, setStepSolved] = useState(false);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [earnedStarsOnComplete, setEarnedStarsOnComplete] = useState<1 | 2 | 3>(3);

  useEffect(() => {
    setSelectedLevelId(defaultSelectedId);
  }, [defaultSelectedId]);

  const activeQuest = challengeLevel ? ISLAND_QUESTS[challengeLevel.id] ?? null : null;
  const currentStep = activeQuest?.steps[stepIndex] ?? null;

  // Auto-play the step's Neural Greek audio whenever a new step opens (unless muted)
  useEffect(() => {
    if (!challengeLevel || challengeCompleted || soundMuted || !currentStep) return;
    const timer = window.setTimeout(() => {
      playGreekAudio(currentStep.audioId);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [challengeLevel, stepIndex, challengeCompleted, soundMuted, currentStep]);

  if (!activeChild) return null;

  const isSchoolLinked = Boolean(activeChild.classroomId);
  const earnedStars = CURRICULUM_LEVELS.reduce(
    (sum, lvl) => sum + (activeChild.levelStars[lvl.id] ?? 0),
    0,
  );
  const totalPossibleStars = CURRICULUM_LEVELS.length * 3;

  const selectedItem =
    resolvedLevels.find((r) => r.level.id === selectedLevelId) ?? resolvedLevels[0];
  const selectedQuest = selectedItem ? ISLAND_QUESTS[selectedItem.level.id] ?? null : null;
  const isSelectedLocked =
    selectedItem?.state === 'teacher_locked' || selectedItem?.state === 'sequence_locked';

  const openChallenge = (level: CurriculumLevel) => {
    setChallengeLevel(level);
    setStepIndex(0);
    setWrongIndices([]);
    setStepHadMistake(false);
    setMistakes(0);
    setShowHint(false);
    setStepSolved(false);
    setChallengeCompleted(false);
    setEarnedStarsOnComplete(3);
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

    setSelectedLevelId(item.level.id);
  };

  const handleAnswerSelect = (optionIdx: number, option: IslandQuestOption) => {
    if (
      !challengeLevel ||
      !activeQuest ||
      !currentStep ||
      stepSolved ||
      challengeCompleted ||
      wrongIndices.includes(optionIdx)
    ) {
      return;
    }

    if (option.isCorrect) {
      setShowHint(false);
      setStepSolved(true);
      playGreekAudio('ui_bravo');
      if (activeChild) {
        trackChildLearningEvent({
          childId: activeChild.id,
          classroomId: activeChild.classroomId,
          eventType: 'island_step',
          targetId: currentStep.audioId,
          metadata: { levelId: challengeLevel.id, stepId: currentStep.id },
        });
      }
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
    if (!challengeLevel || !activeQuest) return;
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
    completeLevel(activeChild.id, challengeLevel.id, earned);
    showToast({
      message: `Μπράβο! +${earned} ★`,
      subMessage: challengeLevel.rewardGiftLabel
        ? `${challengeLevel.title} • Gift Unlocked: ${challengeLevel.rewardGiftLabel}`
        : `${challengeLevel.title} • ${challengeLevel.islandName}`,
      tone: 'olive',
    });
  };

  const handleToggleMute = () => {
    if (!soundMuted) {
      stopGreekAudio();
    }
    toggleSoundMuted();
  };

  const renderLevelMedallion = (item: ResolvedLevelItem, isSelected: boolean) => {
    const { level, state, starsEarned } = item;
    const isLocked = state === 'teacher_locked' || state === 'sequence_locked';
    const isCompleted = state === 'completed';
    const isPlayable = state === 'current' || state === 'unlocked';
    const hasGift = Boolean(level.rewardGiftLabel);
    const giftUnlocked = Boolean(
      level.rewardGiftLabel && activeChild.unlockedGifts.includes(level.rewardGiftLabel),
    );

    const medallionSize =
      state === 'current'
        ? 'h-[88px] w-[88px] md:h-[96px] md:w-[96px]'
        : 'h-[76px] w-[76px] md:h-[84px] md:w-[84px]';

    return (
      <div className="relative flex flex-col items-center">
        {/* Bilingual Milestone Village Gift badge with real illustrated treasure chest */}
        {hasGift ? (
          <div
            className={`mb-2 inline-flex max-w-[178px] items-center gap-2 rounded-2xl border-2 px-2 py-1 text-left ${
              giftUnlocked
                ? 'border-olive-green bg-olive-tint text-olive-green'
                : isLocked
                  ? 'border-[#94A3B8] bg-locked-bg text-locked-text'
                  : 'border-olympus-gold-border bg-olympus-cream text-aegean-navy'
            }`}
          >
            <img
              src="/images/mythiko/map_treasure_chest.webp"
              alt=""
              className={`h-8 w-8 shrink-0 rounded-lg border border-olympus-gold-border object-cover ${
                isLocked ? 'opacity-70 grayscale-[35%]' : ''
              }`}
              draggable={false}
            />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[11px] font-black">
                {level.rewardGiftLabelEl ?? level.rewardGiftLabel}
              </div>
              <div className="truncate text-[10px] font-bold opacity-85">
                {level.rewardGiftLabel}
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-2 h-[42px]" aria-hidden="true" />
        )}

        <div className="relative flex items-center justify-center">
          {/* Gentle pulse halo only on current active island */}
          {state === 'current' ? (
            <span
              aria-hidden="true"
              className="absolute inset-[-7px] rounded-full border-[3px] border-olympus-gold bg-olympus-gold/25 motion-safe:animate-pulse"
            />
          ) : null}

          <button
            type="button"
            onClick={() => handleNodeTap(item)}
            aria-label={`Επίπεδο ${level.levelIndex}: ${level.titleEl} (${level.title}), ${
              isCompleted
                ? `Completed with ${starsEarned} stars`
                : isPlayable
                  ? isSchoolLinked
                    ? 'Unlocked by Teacher, Ready to Play'
                    : 'Ready to Play'
                  : item.lockedReason?.en ?? 'Locked'
            }`}
            className={`relative flex flex-col items-center justify-center rounded-full font-black transition-transform ${medallionSize} ${
              isLocked
                ? 'myth-locked-flat !cursor-pointer'
                : isCompleted
                  ? 'myth-tactile myth-btn-gold'
                  : 'myth-tactile myth-btn-olive'
            } ${isSelected && !isLocked ? 'ring-4 ring-cycladic-white ring-offset-2 ring-offset-aegean-sky' : ''}`}
          >
            {isLocked ? (
              <>
                <div className="flex items-center gap-1 text-locked-text">
                  <Lock className="h-4 w-4 stroke-[2.5]" />
                  <Calendar className="h-3.5 w-3.5 stroke-[2.4]" />
                </div>
                <span className="mt-0.5 text-[18px] font-black leading-none text-locked-text tabular-nums">
                  {level.levelIndex}
                </span>
              </>
            ) : (
              <>
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider opacity-90">
                  Επ. / Lvl
                </span>
                <span className="text-[26px] font-black leading-none tabular-nums">
                  {level.levelIndex}
                </span>
              </>
            )}

            {/* Completed Green Check Badge */}
            {isCompleted ? (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-cycladic-white bg-olive-green text-cycladic-white"
              >
                <Check className="h-4 w-4 stroke-[3]" />
              </span>
            ) : null}

            {/* Active child MythAvatar on current level */}
            {state === 'current' ? (
              <div className="absolute -left-3 -top-3">
                <MythAvatar
                  name={activeChild.displayName}
                  wearable={activeChild.wearable}
                  companion={activeChild.companion}
                  size="sm"
                />
              </div>
            ) : null}
          </button>
        </div>

        {/* Stars row for completed levels, bilingual status chip for unlocked/locked */}
        <div className="mt-2.5 flex flex-col items-center gap-1">
          {isCompleted ? (
            <div className="inline-flex items-center gap-0.5 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-0.5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-3.5 w-3.5 ${
                    s <= starsEarned
                      ? 'fill-olympus-gold text-olympus-gold-dark'
                      : 'text-locked-text/40'
                  }`}
                />
              ))}
            </div>
          ) : isPlayable ? (
            <span className="rounded-full bg-olive-green px-2.5 py-0.5 text-[11px] font-extrabold text-cycladic-white">
              {isSchoolLinked ? 'Ανοιχτό • Teacher' : 'Έτοιμο • Ready'}
            </span>
          ) : (
            <span className="rounded-full border border-[#94A3B8] bg-locked-bg px-2.5 py-0.5 text-[11px] font-extrabold text-locked-text">
              Περ. {level.termNumber} • Term {level.termNumber}
            </span>
          )}

          {/* Bilingual Island & Level Title Card (flat static label) */}
          <div
            className={`mt-1 w-[168px] rounded-2xl border-2 px-2.5 py-1.5 text-center ${
              isLocked
                ? 'border-[#94A3B8] bg-[#E2E8F0] text-locked-text'
                : 'border-aegean-border bg-cycladic-white text-aegean-navy'
            }`}
          >
            <div className="truncate text-[13px] font-black leading-tight">{level.titleEl}</div>
            <div
              className={`truncate text-[11px] font-extrabold leading-tight ${
                isLocked ? 'text-locked-text' : 'text-aegean-cobalt'
              }`}
            >
              {level.title}
            </div>
            <div
              className={`mt-0.5 truncate text-[10.5px] font-bold ${
                isLocked ? 'text-locked-text' : 'text-aegean-navy-muted'
              }`}
            >
              {level.islandNameEl} • {level.islandName}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const hasLockedTerm3 = resolvedLevels.some(
    (r) =>
      r.level.termNumber === 3 &&
      (r.state === 'teacher_locked' || r.state === 'sequence_locked'),
  );

  const calloutLeftPct =
    selectedItem?.level.termNumber === 1
      ? 48
      : selectedItem?.level.termNumber === 3
        ? 53
        : 51;

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-b from-[#78C7F0] via-[#4BAFE3] to-[#2B8CC8] pt-[env(safe-area-inset-top)] text-aegean-navy md:pb-[env(safe-area-inset-bottom)]">
      {/* Bright Distant Horizon Sky Band, Puffy Clouds & Gentle Aegean Sea Ripples */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-x-0 top-0 h-56"
          style={{
            background:
              'linear-gradient(180deg, #E8F6FF 0%, #C7EAFE 48%, rgba(120,199,240,0) 100%)',
          }}
        />
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-12 h-52 w-full opacity-90"
        >
          {/* Puffy White Aegean Horizon Clouds */}
          <g fill="#FFFFFF" fillOpacity="0.88">
            <ellipse cx="140" cy="64" rx="85" ry="26" />
            <circle cx="110" cy="52" r="30" />
            <circle cx="155" cy="46" r="34" />
            <ellipse cx="520" cy="48" rx="95" ry="24" />
            <circle cx="490" cy="38" r="28" />
            <circle cx="545" cy="36" r="30" />
            <ellipse cx="1060" cy="58" rx="110" ry="28" />
            <circle cx="1015" cy="45" r="34" />
            <circle cx="1080" cy="40" r="38" />
            <ellipse cx="1330" cy="70" rx="90" ry="24" />
            <circle cx="1310" cy="56" r="30" />
          </g>
          {/* Gentle White Sea Ripples */}
          <path
            d="M40,210 Q180,195 320,210 T600,210 T880,210 T1160,210 T1440,210"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.32"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M0,265 Q210,250 420,265 T840,265 T1260,265 T1440,265"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.24"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Slim Single-Row Greek-First Top HUD Bar */}
      <header className="relative z-30 shrink-0 border-b-2 border-aegean-border bg-cycladic-white/95 px-2.5 py-1.5 backdrop-blur-xs md:px-6 md:py-2.5">
        <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopGreekAudio();
                navigate('/kid/home');
              }}
              aria-label="Αρχική • Home"
              className="myth-tactile myth-btn-white inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-black sm:h-10 sm:px-3.5 sm:text-[14px]"
            >
              <ArrowLeft className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
              <span>Αρχική</span>
            </button>
            <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-aegean-border bg-aegean-mist px-2.5 py-1 sm:rounded-2xl sm:border-2 sm:px-3.5 sm:py-1.5">
              <Compass className="h-4 w-4 shrink-0 text-aegean-cobalt sm:h-5 sm:w-5" aria-hidden="true" />
              <span className="truncate text-[13px] font-black text-aegean-navy sm:hidden">
                Χάρτης
              </span>
              <BilingualLabel
                el="Χάρτης Οδύσσειας"
                en="Odyssey Map"
                primary="el"
                className="hidden sm:flex"
                primaryClassName="text-[15px]"
                secondaryClassName="text-[11px]"
              />
            </div>
          </div>

          {/* Center Bilingual Mode Badge (md+ only to keep mobile top bar a single slim row) */}
          <div className="hidden justify-center md:flex">
            {isSchoolLinked && classroom ? (
              <div
                className="inline-flex max-w-full items-center gap-2 rounded-full border-2 border-aegean-border bg-cycladic-white py-1 pl-1.5 pr-3.5 text-[13px] font-extrabold text-aegean-navy"
                title={`${classroom.schoolName} • Τάξη ${classroom.teacherDisplayName} • Term ${classroom.activeTerm}`}
              >
                <SchoolLogoAvatar
                  schoolName={classroom.schoolName}
                  logoUrl={classroom.schoolLogoUrl}
                  size="xs"
                />
                <span className="truncate">{classroom.schoolName}</span>
                <span className="hidden shrink-0 text-aegean-navy-muted lg:inline">
                  • Τάξη {classroom.teacherDisplayName}
                </span>
                <span className="shrink-0 rounded-full border border-olive-green/30 bg-olive-tint px-2 py-0.5 text-[11.5px] font-black text-olive-green">
                  Term {classroom.activeTerm}
                </span>
              </div>
            ) : (
              <MythBadge tone="cobalt" className="px-4 py-1.5 text-[13px]">
                <span>Οικογενειακή Λειτουργία • Family Mode</span>
              </MythBadge>
            )}
          </div>

          {/* Right Stars & Sound */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <MythBadge tone="gold" className="px-2.5 py-1 text-[12.5px] tabular-nums sm:px-3.5 sm:py-1.5 sm:text-[14px]">
              <span>
                {earnedStars}/{totalPossibleStars} ★
              </span>
            </MythBadge>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={soundMuted ? 'Unmute sound' : 'Mute sound'}
              className="myth-tactile myth-btn-white flex h-9 w-9 items-center justify-center rounded-full sm:h-11 sm:w-11 sm:rounded-2xl"
            >
              {soundMuted ? <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Archipelago Content */}
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto flex min-h-full w-full max-w-[1344px] flex-col justify-between gap-3 px-3 pb-4 pt-2 sm:gap-4 sm:px-4 md:pb-8 md:pt-4">
        {/* Tappable Aegean Map Scenery Chips (compact single-row scroll on mobile) */}
        <section
          aria-label="Aegean Map Greek Words"
          className="mx-auto flex w-full max-w-[1120px] items-center gap-2 overflow-x-auto rounded-[18px] border-2 border-aegean-border bg-cycladic-white/90 px-2.5 py-1.5 backdrop-blur-xs sm:rounded-[22px] sm:justify-between sm:px-4 sm:py-2.5"
        >
          <span className="shrink-0 text-[12px] font-black text-aegean-cobalt sm:hidden">
            Αιγαίο:
          </span>
          <BilingualLabel
            el="Άκουσε το Αιγαίο!"
            en="Tap Aegean words to hear Greek"
            primary="el"
            className="hidden shrink-0 text-left sm:flex"
            primaryClassName="text-[14.5px]"
            secondaryClassName="text-[11.5px]"
          />
          <div className="flex shrink-0 items-center gap-1.5 sm:flex-wrap sm:justify-center sm:gap-2">
            {AEGEAN_SCENERY_WORDS.map((wordId) => (
              <GreekWordChip key={wordId} audioId={wordId} showPhonetic />
            ))}
          </div>
        </section>

        {/* Tablet/Desktop Horizontal Winding Archipelago (Term 1 -> Term 3 Mount Olympus) */}
        <section aria-label="Aegean Islands Path" className="hidden md:block">
          {/* Bilingual Term Progress Headers */}
          <div className="mb-4 grid grid-cols-3 gap-4 px-2">
            <div className="myth-panel-static flex items-center justify-between rounded-2xl px-4 py-2.5">
              <BilingualLabel
                el="Περίοδος 1 • Λιμάνι"
                en="Term 1 • Harbor"
                primary="el"
                primaryClassName="text-sm"
                secondaryClassName="text-[11.5px]"
              />
              <span className="text-xs font-extrabold text-aegean-navy-muted">Επ. 1–3</span>
            </div>
            <div className="myth-panel-static flex items-center justify-between rounded-2xl px-4 py-2.5">
              <BilingualLabel
                el="Περίοδος 2 • Νησιά Αιγαίου"
                en="Term 2 • Aegean Isles"
                primary="el"
                primaryClassName="text-sm"
                secondaryClassName="text-[11.5px]"
              />
              <span className="text-xs font-extrabold text-aegean-navy-muted">Επ. 4–6</span>
            </div>
            <div className="myth-panel-static flex items-center justify-between rounded-2xl border-olympus-gold-border bg-olympus-cream px-4 py-2.5">
              <BilingualLabel
                el="Περίοδος 3 • Όλυμπος"
                en="Term 3 • Mount Olympus"
                primary="el"
                primaryClassName="text-sm"
                secondaryClassName="text-[11.5px]"
              />
              <span className="text-xs font-extrabold text-aegean-navy-muted">Επ. 7–8</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-4">
            <div
              className="relative mx-auto h-[660px] min-w-[1080px] overflow-hidden rounded-[30px] border-[3px] border-cycladic-white/90 shadow-[0_14px_34px_rgba(7,47,99,0.22)]"
              style={{
                background:
                  'linear-gradient(180deg, #E2F4FF 0%, #BAE4FD 15%, #78C7F0 25%, #4BAFE3 62%, #2B8CC8 100%)',
              }}
            >
              {/* Full-Bleed Illustrated Aegean Sea, Islands, Stepping Stones & Mount Olympus SVG */}
              <svg
                viewBox="0 0 1200 660"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full select-none"
              >
                <defs>
                  <linearGradient id="aegean-sea-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#78C7F0" />
                    <stop offset="52%" stopColor="#4BAFE3" />
                    <stop offset="100%" stopColor="#2B8CC8" />
                  </linearGradient>
                  <linearGradient id="olympus-rock" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#B8C7D9" />
                    <stop offset="100%" stopColor="#7C91AB" />
                  </linearGradient>
                </defs>

                {/* Bright Distant Horizon Sky & Sea Line */}
                <rect x="0" y="0" width="1200" height="106" fill="#E8F6FF" />
                <rect x="0" y="70" width="1200" height="44" fill="#CBEBFE" opacity="0.7" />
                <rect x="0" y="106" width="1200" height="554" fill="url(#aegean-sea-grad)" />
                <line x1="0" y1="106" x2="1200" y2="106" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" />

                {/* Distant Aegean Silhouette Isles along Horizon */}
                <path d="M180,106 Q230,86 285,106 Z" fill="#8CC9B8" opacity="0.65" />
                <path d="M620,106 Q665,92 710,106 Z" fill="#8CC9B8" opacity="0.55" />

                {/* Puffy Horizon Clouds */}
                <g fill="#FFFFFF" fillOpacity="0.92">
                  <ellipse cx="115" cy="46" rx="70" ry="20" />
                  <circle cx="95" cy="36" r="24" />
                  <circle cx="132" cy="33" r="27" />
                  <ellipse cx="445" cy="38" rx="68" ry="18" />
                  <circle cx="430" cy="29" r="22" />
                  <circle cx="465" cy="27" r="24" />
                  <ellipse cx="835" cy="44" rx="75" ry="20" />
                  <circle cx="812" cy="34" r="24" />
                  <circle cx="852" cy="30" r="28" />
                  <ellipse cx="1115" cy="52" rx="82" ry="22" />
                  <circle cx="1095" cy="38" r="28" />
                  <circle cx="1138" cy="40" r="26" />
                </g>

                {/* Gentle White Sea Ripples */}
                <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
                  <path d="M360,152 Q405,146 450,152" strokeOpacity="0.45" strokeWidth="2.5" />
                  <path d="M510,286 Q565,279 620,286" strokeOpacity="0.4" strokeWidth="2.5" />
                  <path d="M735,235 Q778,229 820,235" strokeOpacity="0.42" strokeWidth="2.5" />
                  <path d="M375,355 Q415,349 455,355" strokeOpacity="0.38" strokeWidth="2.5" />
                  <path d="M475,595 Q540,588 605,595" strokeOpacity="0.38" strokeWidth="3" />
                  <path d="M740,598 Q795,592 850,598" strokeOpacity="0.35" strokeWidth="2.5" />
                  <path d="M920,618 Q985,610 1050,618" strokeOpacity="0.35" strokeWidth="2.5" />
                </g>

                {/* Turquoise Lagoon Shallows Halo under All Islands */}
                <g fill="#7EE6EE" fillOpacity="0.36">
                  <path d="M-20,165 C150,150 375,180 370,285 C365,375 305,405 320,490 C335,575 365,625 320,665 L-20,665 Z" />
                  <ellipse cx="432" cy="534" rx="108" ry="62" />
                  <ellipse cx="630" cy="444" rx="158" ry="118" />
                  <ellipse cx="828" cy="526" rx="105" ry="62" />
                  <path d="M845,255 C885,175 1030,145 1215,175 L1215,595 C1110,605 970,565 945,485 C925,425 830,340 845,255 Z" />
                </g>

                {/* Island 1: Left Harbor Peninsula & Olive Grove Cove (Term 1) */}
                <path
                  d="M-15,180 C140,165 352,190 348,278 C344,352 268,365 282,448 C294,515 342,575 292,665 L-15,665 Z"
                  fill="#F5DFAC"
                  stroke="#D6B575"
                  strokeWidth="3"
                />
                <path
                  d="M-15,192 C125,180 326,202 322,272 C318,332 238,348 250,435 C262,510 302,568 255,665 L-15,665 Z"
                  fill="#8CCB55"
                />
                <path
                  d="M-15,245 C90,230 220,255 245,315 C210,360 155,395 190,480 C215,540 210,610 180,665 L-15,665 Z"
                  fill="#73B53C"
                  opacity="0.7"
                />

                {/* Island 2: Crete Maze Stepping-Stone Islet (Level 4) */}
                <ellipse cx="432" cy="530" rx="86" ry="48" fill="#F5DFAC" stroke="#D6B575" strokeWidth="3" />
                <ellipse cx="432" cy="524" rx="70" ry="36" fill="#8CCB55" />

                {/* Island 3: Center Term 2 Pattern Island (Level 5) */}
                <path
                  d="M492,438 C492,368 565,332 636,332 C708,332 764,376 764,442 C764,508 702,540 632,540 C556,540 492,502 492,438 Z"
                  fill="#F5DFAC"
                  stroke="#D6B575"
                  strokeWidth="3.5"
                />
                <path
                  d="M510,435 C510,378 574,346 636,346 C698,346 746,386 746,438 C746,492 692,522 630,522 C564,522 510,486 510,435 Z"
                  fill="#8CCB55"
                />
                <path
                  d="M535,442 C565,412 635,410 698,432 C718,440 726,464 714,484 C686,508 584,514 540,480 C526,468 525,452 535,442 Z"
                  fill="#73B53C"
                  opacity="0.65"
                />

                {/* Island 4: Delphi Bay Islet (Level 6) */}
                <ellipse cx="828" cy="522" rx="84" ry="48" fill="#F5DFAC" stroke="#D6B575" strokeWidth="3" />
                <ellipse cx="828" cy="516" rx="68" ry="36" fill="#8CCB55" />

                {/* Island 5: Mount Olympus & Ithaca Archipelago (Term 3) */}
                <path
                  d="M862,258 C886,192 990,164 1212,182 L1212,562 C1130,575 1030,545 1010,478 C992,418 932,378 898,342 C868,310 852,286 862,258 Z"
                  fill="#F5DFAC"
                  stroke="#D6B575"
                  strokeWidth="3.5"
                />
                <path
                  d="M878,258 C902,202 998,176 1212,194 L1212,538 C1136,548 1052,522 1032,464 C1012,404 950,368 914,332 C886,304 870,282 878,258 Z"
                  fill="#8CCB55"
                />

                {/* Snow-Capped Mount Olympus Peak + Layered Marble Parthenon Temples */}
                <g transform="translate(918, 52)">
                  {/* Distant Rear Mountain */}
                  <polygon points="105,150 185,36 268,150" fill="#9DB1C9" />
                  <polygon points="164,66 185,36 206,66 192,62 182,70 172,62" fill="#FFFFFF" />

                  {/* Main Snow-Capped Mount Olympus Peak */}
                  <polygon points="12,162 126,10 245,162" fill="url(#olympus-rock)" stroke="#64748B" strokeWidth="2" />
                  {/* Highlight Ridge */}
                  <polygon points="126,10 126,162 245,162" fill="#94A3B8" opacity="0.4" />
                  {/* Crisp Snow Cap */}
                  <polygon
                    points="85,66 126,10 168,66 150,58 134,70 120,56 104,68"
                    fill="#FFFFFF"
                  />

                  {/* Upper Marble Parthenon Sanctuary */}
                  <g transform="translate(150, 74)">
                    <polygon points="44,0 0,16 88,16" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
                    <rect x="6" y="16" width="76" height="5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
                    <rect x="11" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
                    <rect x="26" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
                    <rect x="41" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
                    <rect x="56" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
                    <rect x="71" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
                    <rect x="2" y="45" width="84" height="6" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
                  </g>

                  {/* Lower Forefront Parthenon Temple */}
                  <g transform="translate(178, 128)">
                    <polygon points="48,0 0,18 96,18" fill="#FFFFFF" stroke="#475569" strokeWidth="1.8" />
                    <rect x="6" y="18" width="84" height="6" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
                    <rect x="10" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
                    <rect x="26" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
                    <rect x="44" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
                    <rect x="62" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
                    <rect x="78" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
                    <rect x="0" y="52" width="96" height="7" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
                  </g>

                  {/* Broken Doric Columns on Olympus Foothills */}
                  <g transform="translate(26, 134)">
                    <rect x="0" y="26" width="48" height="6" rx="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
                    <rect x="6" y="4" width="8" height="22" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
                    <rect x="4" y="2" width="12" height="4" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
                    <rect x="21" y="9" width="8" height="17" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
                    <rect x="36" y="13" width="8" height="13" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
                  </g>
                </g>

                {/* Misty Olympus Clouds Framing Term 3 Zone */}
                <g fill="#FFFFFF" fillOpacity="0.72">
                  <ellipse cx="900" cy="235" rx="52" ry="18" />
                  <circle cx="885" cy="226" r="18" />
                  <circle cx="918" cy="224" r="20" />
                  <ellipse cx="1142" cy="296" rx="68" ry="22" />
                  <circle cx="1125" cy="285" r="22" />
                  <circle cx="1162" cy="288" r="20" />
                  <ellipse cx="1015" cy="542" rx="60" ry="18" />
                </g>

                {/* Curved Cobblestone Stepping-Stone Trail Connecting Levels 1 -> 8 */}
                <path
                  d="M 108,256 C 175,232 238,236 300,266 C 325,335 280,415 228,510 C 295,536 365,534 432,516 C 505,496 575,462 636,444 C 705,465 770,502 828,514 C 875,442 896,342 924,238 C 990,284 1052,356 1104,460"
                  fill="none"
                  stroke="#0B4F9C"
                  strokeOpacity="0.22"
                  strokeWidth="8"
                  strokeDasharray="10 10"
                  strokeLinecap="round"
                />
                {STEPPING_STONES.map((stone, idx) => (
                  <g
                    key={idx}
                    transform={`translate(${stone.x}, ${stone.y}) rotate(${stone.rot})`}
                  >
                    <rect
                      x={-stone.w / 2}
                      y={-stone.h / 2 + 3}
                      width={stone.w}
                      height={stone.h}
                      rx={7}
                      fill="#B9B09A"
                    />
                    <rect
                      x={-stone.w / 2}
                      y={-stone.h / 2}
                      width={stone.w}
                      height={stone.h}
                      rx={7}
                      fill="#F3EFE2"
                      stroke="#8E8572"
                      strokeWidth="2"
                    />
                  </g>
                ))}

                {/* Tiny Illustrated Wooden Aegean Sailing Boats */}
                <g transform="translate(362, 212)">
                  <path d="M0,18 L34,18 L28,26 L6,26 Z" fill="#9A5B2C" stroke="#5E3415" strokeWidth="1.5" />
                  <line x1="17" y1="0" x2="17" y2="18" stroke="#5E3415" strokeWidth="2" />
                  <path d="M18,2 Q29,9 26,16 L18,16 Z" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
                  <path d="M16,4 Q8,10 10,16 L16,16 Z" fill="#FDE68A" />
                </g>
                <g transform="translate(748, 366) scale(0.92)">
                  <path d="M0,18 L34,18 L28,26 L6,26 Z" fill="#9A5B2C" stroke="#5E3415" strokeWidth="1.5" />
                  <line x1="17" y1="0" x2="17" y2="18" stroke="#5E3415" strokeWidth="2" />
                  <path d="M18,2 Q29,9 26,16 L18,16 Z" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
                  <path d="M16,4 Q8,10 10,16 L16,16 Z" fill="#FDE68A" />
                </g>

                {/* Playful Leaping Aegean Dolphins in Coves */}
                <g transform="translate(210, 326)" opacity="0.82">
                  <path
                    d="M4,18 C10,4 28,2 38,14 C32,12 24,14 18,20 C14,24 10,20 4,18 Z"
                    fill="#1D74D2"
                    stroke="#0B4F9C"
                    strokeWidth="1.5"
                  />
                  <path d="M16,8 L20,2 L23,8 Z" fill="#1D74D2" />
                </g>
                <g transform="translate(502, 570) scale(-1, 1)" opacity="0.78">
                  <path
                    d="M4,18 C10,4 28,2 38,14 C32,12 24,14 18,20 C14,24 10,20 4,18 Z"
                    fill="#1D74D2"
                    stroke="#0B4F9C"
                    strokeWidth="1.5"
                  />
                  <path d="M16,8 L20,2 L23,8 Z" fill="#1D74D2" />
                </g>
              </svg>

              {/* Real Transparent Illustrated Greek Villages Layered onto the Islands */}
              <img
                src="/images/mythiko/scene_hills_left.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -left-3 top-[86px] z-[5] w-[250px] select-none opacity-95"
                draggable={false}
              />
              <img
                src="/images/mythiko/scene_santorini_corner.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 z-[6] w-[235px] select-none"
                draggable={false}
              />
              <img
                src="/images/mythiko/scene_hills_right.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-[42.5%] top-[244px] z-[6] w-[230px] select-none"
                draggable={false}
              />

              {/* Term 3 Teacher-Locked Floating Pill above Mount Olympus */}
              {hasLockedTerm3 ? (
                <div className="pointer-events-none absolute right-6 top-5 z-20 inline-flex items-center gap-2 rounded-full border-2 border-[#94A3B8] bg-cycladic-white/95 px-3.5 py-1.5 text-xs font-extrabold text-locked-text">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>Περ. 3 • Unlocks in Term 3 • Teacher Controlled</span>
                </div>
              ) : null}

              {/* Active Level Callout Card (Crisp White, Cobalt Border & Solid Bottom Shadow) */}
              {selectedItem ? (
                <div
                  className="absolute top-4 z-30 w-[396px] -translate-x-1/2 transition-all duration-200"
                  style={{ left: `${calloutLeftPct}%` }}
                >
                  <div className="relative rounded-[24px] border-[3px] border-aegean-cobalt bg-cycladic-white p-3.5 shadow-[0_6px_0_#072F63]">
                    <div className="flex items-start gap-3">
                      <MythAvatar
                        name={activeChild.displayName}
                        wearable={activeChild.wearable}
                        companion={activeChild.companion}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-olympus-gold px-2.5 py-0.5 text-[11px] font-black text-aegean-navy">
                            {selectedQuest?.emoji ? `${selectedQuest.emoji} ` : ''}Επ. {selectedItem.level.levelIndex} • Lvl {selectedItem.level.levelIndex}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                              isSelectedLocked
                                ? 'bg-locked-bg text-locked-text'
                                : 'bg-olive-tint text-olive-green'
                            }`}
                          >
                            {isSelectedLocked
                              ? 'Κλειδωμένο • Locked'
                              : selectedItem.state === 'completed'
                                ? 'Ολοκληρώθηκε • Done'
                                : isSchoolLinked
                                  ? 'Unlocked by Teacher'
                                  : 'Έτοιμο • Ready'}
                          </span>
                        </div>
                        <h2 className="mt-1 truncate text-[18px] font-black leading-tight text-aegean-navy">
                          {selectedItem.level.titleEl}
                        </h2>
                        <p className="truncate text-[12.5px] font-extrabold text-aegean-cobalt">
                          {selectedItem.level.levelIndex}. {selectedItem.level.title}
                        </p>
                      </div>
                    </div>

                    {/* Tappable Greek Curriculum Vocabulary Chips for this Island */}
                    {selectedQuest ? (
                      <div className="mt-2.5 rounded-2xl border border-aegean-border bg-aegean-mist/75 p-2">
                        <div className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
                          Λέξεις Νησιού • Tap to Hear Greek
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedQuest.wordIds.slice(0, 6).map((wordId) => (
                            <GreekWordChip
                              key={wordId}
                              audioId={wordId}
                              className="!px-2.5 !py-1 !text-[12px]"
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-2.5 flex items-center justify-between gap-2.5">
                      <div className="min-w-0 text-[11px] font-bold text-aegean-navy-muted">
                        <div className="truncate">{selectedItem.level.islandNameEl}</div>
                        <div className="truncate">{selectedItem.level.skillTopic}</div>
                      </div>
                      <MythButton
                        variant="olive"
                        size="portal"
                        disabled={isSelectedLocked}
                        icon={
                          isSelectedLocked ? (
                            <Lock className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4 fill-current" />
                          )
                        }
                        onClick={() => openChallenge(selectedItem.level)}
                        className="shrink-0 !px-5"
                      >
                        {isSelectedLocked ? (
                          <span>Κλειδωμένο</span>
                        ) : (
                          <span>PLAY • Πάμε!</span>
                        )}
                      </MythButton>
                    </div>

                    {/* Speech Pointer Triangle */}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-[11px] left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-aegean-cobalt bg-cycladic-white"
                    />
                  </div>
                </div>
              ) : null}

              {/* Positioned Island Level Medallions (Levels 1-8) */}
              {resolvedLevels.map((item) => {
                const pos = ARCHIPELAGO_NODE_LAYOUT[item.level.id] ?? { leftPct: 50, topPx: 300 };
                return (
                  <div
                    key={item.level.id}
                    style={{ left: `${pos.leftPct}%`, top: `${pos.topPx}px` }}
                    className="absolute z-20 -translate-x-1/2"
                  >
                    {renderLevelMedallion(item, selectedItem?.level.id === item.level.id)}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mobile (< md) Vertical Stepping-Stone Climb */}
        <section aria-label="Mobile Island Climb" className="flex flex-col gap-3.5 md:hidden">
          {([1, 2, 3] as const).map((term) => {
            const termLevels = resolvedLevels.filter((r) => r.level.termNumber === term);
            const termEl =
              term === 1
                ? 'Περίοδος 1 • Λιμάνι Αιγαίου'
                : term === 2
                  ? 'Περίοδος 2 • Νησιά Αιγαίου'
                  : 'Περίοδος 3 • Όλυμπος';
            const termEn =
              term === 1
                ? 'Term 1 • Aegean Harbor'
                : term === 2
                  ? 'Term 2 • Aegean Isles'
                  : 'Term 3 • Mount Olympus';

            return (
              <div key={term} className="flex flex-col gap-3">
                <div className="myth-panel-static mx-auto rounded-full px-3.5 py-1 text-center">
                  <BilingualLabel
                    el={termEl}
                    en={termEn}
                    primary="el"
                    primaryClassName="text-xs"
                    secondaryClassName="text-[10.5px]"
                  />
                </div>
                <div className="relative flex flex-col items-center gap-4">
                  {termLevels.map((item, idx) => {
                    const horizontalShift = idx % 2 === 0 ? '-translate-x-5' : 'translate-x-5';
                    return (
                      <div key={item.level.id} className={`relative z-10 ${horizontalShift}`}>
                        {renderLevelMedallion(item, selectedItem?.level.id === item.level.id)}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
        </div>
      </main>

      {/* Mobile Pinned Bottom Action Card (Compact & Prominent Play Quest CTA) */}
      {selectedItem ? (
        <div className="relative z-30 shrink-0 border-t-2 border-aegean-border bg-cycladic-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xs md:hidden">
          <div className="mx-auto flex max-w-md flex-col gap-1.5">
            {selectedQuest ? (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {selectedQuest.wordIds.slice(0, 6).map((wordId) => (
                  <GreekWordChip
                    key={wordId}
                    audioId={wordId}
                    className="shrink-0 !px-2 !py-0.5 !text-[11.5px]"
                  />
                ))}
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy">
                    {selectedQuest?.emoji ? `${selectedQuest.emoji} ` : ''}Επ. {selectedItem.level.levelIndex}
                  </span>
                  <span
                    className={`truncate text-[11px] font-extrabold ${
                      isSelectedLocked ? 'text-locked-text' : 'text-olive-green'
                    }`}
                  >
                    {isSelectedLocked
                      ? 'Κλειδωμένο'
                      : selectedItem.state === 'completed'
                        ? 'Ξανά • Replay'
                        : isSchoolLinked
                          ? 'Ανοιχτό'
                          : 'Έτοιμο • Ready'}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[15px] font-black leading-tight text-aegean-navy">
                  {selectedItem.level.titleEl}
                </div>
                <div className="truncate text-[11.5px] font-bold text-aegean-navy-muted">
                  {selectedItem.level.title}
                </div>
              </div>

              <MythButton
                variant="olive"
                size="portal"
                disabled={isSelectedLocked}
                onClick={() => openChallenge(selectedItem.level)}
                className="shrink-0 !min-h-[44px] !px-4 !text-[14px]"
              >
                {isSelectedLocked ? 'Locked' : 'Πάμε! • PLAY'}
              </MythButton>
            </div>
          </div>
        </div>
      ) : null}

      {/* 4-Step Interactive Greek Island Quest Modal */}
      <MythModal
        open={Boolean(challengeLevel && activeQuest && currentStep)}
        onClose={() => {
          stopGreekAudio();
          setChallengeLevel(null);
        }}
        ariaLabelledBy="challenge-modal-title"
        maxWidthClass="max-w-lg"
        panelClassName="p-5 sm:p-7"
      >
        {challengeLevel && activeQuest && currentStep ? (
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
                <h2
                  id="challenge-modal-title"
                  className="mt-2 text-2xl font-black text-aegean-navy"
                >
                  {challengeLevel.titleEl}
                </h2>
                <p className="text-xs font-extrabold text-aegean-cobalt">{challengeLevel.title}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopGreekAudio();
                  setChallengeLevel(null);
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
                    <p className="text-sm font-black text-aegean-navy">
                      🦉 {currentStep.hintEl}
                    </p>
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
                        className={`w-full justify-start text-left ${
                          isWrongTry ? 'opacity-65' : ''
                        }`}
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
                      setChallengeLevel(null);
                      navigate(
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
              <div className="mt-5 text-center">
                {/* 1-3 Earned Stars Display */}
                <div className="mb-3 flex items-center justify-center gap-2">
                  {[1, 2, 3].map((starNum) => {
                    const lit = starNum <= earnedStarsOnComplete;
                    return (
                      <div
                        key={starNum}
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 ${
                          lit
                            ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy'
                            : 'border-aegean-border bg-aegean-mist text-locked-text opacity-45'
                        }`}
                      >
                        <Star
                          className={`h-7 w-7 ${
                            lit ? 'fill-aegean-navy text-aegean-navy' : 'text-locked-text'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="mx-auto inline-flex items-center gap-2 rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-5 py-2 text-lg font-black text-aegean-navy">
                  <Sparkles className="h-5 w-5" />
                  <span>+{earnedStarsOnComplete} ★ Κέρδισες! • Earned!</span>
                </div>

                <h3 className="mt-3 text-2xl font-black text-aegean-navy">
                  Μπράβο, {activeChild.displayName}!
                </h3>
                <p className="mt-2 text-sm font-extrabold text-aegean-navy">
                  Ολοκλήρωσες το «{challengeLevel.titleEl}» ({challengeLevel.islandNameEl})!
                </p>
                <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                  You completed {challengeLevel.islandName}, {activeChild.displayName}! ({challengeLevel.title})
                </p>

                {challengeLevel.rewardGiftLabel ? (
                  <div className="mt-4 flex items-center justify-center gap-2.5 rounded-2xl border-2 border-olive-green bg-olive-tint px-4 py-3 text-left text-olive-green">
                    <Gift className="h-5 w-5 shrink-0" />
                    <div>
                      <div className="text-sm font-black">
                        Δώρο Χωριού: {challengeLevel.rewardGiftLabelEl ?? challengeLevel.rewardGiftLabel}!
                      </div>
                      <div className="text-xs font-bold">
                        Village Gift Unlocked: {challengeLevel.rewardGiftLabel}
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="mt-5 flex flex-col gap-2.5">
                  <MythButton
                    variant="cobalt"
                    size="kid"
                    icon={<Gamepad2 className="h-5 w-5" />}
                    onClick={() => {
                      stopGreekAudio();
                      setChallengeLevel(null);
                      navigate(
                        `/kid/games?theme=${activeQuest.themeKey}&game=${activeQuest.recommendedMiniGame}`,
                      );
                    }}
                    className="w-full"
                  >
                    <BilingualLabel
                      el="Εξάσκηση στα Παιχνίδια"
                      en="Practice Theme in Mini-Games"
                      primary="el"
                      dark
                      primaryClassName="text-[15.5px]"
                      secondaryClassName="text-[11.5px]"
                    />
                  </MythButton>

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <MythButton
                      variant="gold"
                      size="portal"
                      icon={<Gift className="h-5 w-5" />}
                      onClick={() => {
                        stopGreekAudio();
                        navigate('/kid/village');
                      }}
                      className="flex-1"
                    >
                      <BilingualLabel
                        el="Άνοιξε το Χωριό"
                        en="Open Village"
                        primary="el"
                        primaryClassName="text-[14.5px]"
                        secondaryClassName="text-[11.5px] !text-aegean-navy/90"
                      />
                    </MythButton>
                    <MythButton
                      variant="olive"
                      size="portal"
                      onClick={() => setChallengeLevel(null)}
                      className="flex-1"
                    >
                      <BilingualLabel
                        el="Μείνε στον Χάρτη"
                        en="Stay on Map"
                        primary="el"
                        dark
                        primaryClassName="text-[14.5px]"
                        secondaryClassName="text-[11.5px]"
                      />
                    </MythButton>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </MythModal>
    </div>
  );
}
